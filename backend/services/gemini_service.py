import os
import json
import time
import logging
from typing import Optional, List, Dict, Any
from dotenv import load_dotenv
import google.generativeai as genai

# Load environment variables
load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"))

logger = logging.getLogger("smart_governance_gemini")
logging.basicConfig(level=logging.INFO)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

_configured = False


def get_gemini_client():
    global _configured
    if not GEMINI_API_KEY:
        logger.warning("GEMINI_API_KEY is not set in environment or .env file.")
        return False
    if not _configured:
        try:
            genai.configure(api_key=GEMINI_API_KEY)
            _configured = True
        except Exception as e:
            logger.error(f"Failed to configure Gemini client: {e}")
            return False
    return True


def get_model(preferred: str = "flash"):
    get_gemini_client()
    if preferred == "pro":
        candidate_models = ["gemini-2.5-pro", "gemini-pro-latest", "gemini-2.5-flash"]
    else:
        candidate_models = ["gemini-2.5-flash", "gemini-flash-latest", "gemini-2.5-pro"]

    for name in candidate_models:
        try:
            return genai.GenerativeModel(name)
        except Exception:
            continue

    return genai.GenerativeModel("gemini-2.5-flash")


# --- 1. PHOTO VERIFICATION / SEVERITY SCORING ---
def analyze_complaint_photo(image_bytes: Optional[bytes], description: str) -> Dict[str, Any]:
    """
    Analyzes complaint photo and description to classify severity (low/medium/high)
    and describe the detected issue.
    """
    # Heuristic fallback
    fallback_severity = "medium"
    desc_lower = description.lower()
    if any(w in desc_lower for w in ["hazard", "danger", "collapsed", "fire", "crack", "spark", "deep hole", "urgent", "bleeding"]):
        fallback_severity = "high"
    elif any(w in desc_lower for w in ["minor", "cosmetic", "paint", "small", "litter"]):
        fallback_severity = "low"

    fallback = {
        "severity": fallback_severity,
        "detected_issue": f"Civic grievance regarding: {description[:80]}",
        "confidence": 0.75,
    }

    if not GEMINI_API_KEY:
        return fallback

    try:
        model = get_model("flash")
        prompt = (
            "You are an AI civic infrastructure engineer. Analyze this civic complaint.\n"
            f"Citizen Description: {description}\n\n"
            "Evaluate the hazard and severity. Return a JSON object with keys:\n"
            "- severity: \"low\" | \"medium\" | \"high\"\n"
            "- detected_issue: concise 1-sentence description of the observed defect\n"
            "- confidence: float from 0.0 to 1.0\n"
            "Return ONLY raw JSON."
        )

        contents = [prompt]
        if image_bytes:
            contents.append({
                "mime_type": "image/jpeg",
                "data": image_bytes
            })

        response = model.generate_content(
            contents,
            generation_config={"response_mime_type": "application/json", "temperature": 0.2}
        )

        if response and response.text:
            data = json.loads(response.text.strip())
            sev = str(data.get("severity", "medium")).lower()
            if sev not in ["low", "medium", "high"]:
                sev = fallback_severity
            return {
                "severity": sev,
                "detected_issue": data.get("detected_issue", fallback["detected_issue"]),
                "confidence": float(data.get("confidence", 0.85)),
            }
    except Exception as e:
        logger.error(f"Error in analyze_complaint_photo: {e}")

    return fallback


# --- 2. DUPLICATE COMPLAINT DETECTION ---
def check_duplicate(
    new_description: str,
    new_lat: Optional[float],
    new_lng: Optional[float],
    nearby_complaints: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """
    Evaluates semantic similarity between the new complaint and nearby unclosed complaints.
    """
    if not nearby_complaints:
        return {"is_duplicate": False, "matched_complaint_id": None, "confidence": 0.0, "reason": ""}

    # Heuristic fallback
    for c in nearby_complaints:
        old_desc = c.get("description", "").lower()
        new_desc = new_description.lower()
        words_new = set(new_desc.split())
        words_old = set(old_desc.split())
        overlap = len(words_new.intersection(words_old))
        if len(words_new) > 0 and (overlap / len(words_new)) > 0.65:
            return {
                "is_duplicate": True,
                "matched_complaint_id": c.get("id"),
                "confidence": 0.8,
                "reason": "High keyword overlap with nearby active grievance.",
            }

    if not GEMINI_API_KEY:
        return {"is_duplicate": False, "matched_complaint_id": None, "confidence": 0.0, "reason": ""}

    try:
        model = get_model("flash")
        candidates_text = "\n".join([
            f"- ID {c['id']}: Category: {c.get('category')}, Description: {c.get('description')}"
            for c in nearby_complaints[:5]
        ])

        prompt = (
            "You are an AI civic duplicate detector. Determine if the NEW complaint is describing the exact same issue/incident as any of the NEARBY existing complaints.\n\n"
            f"NEW COMPLAINT:\n\"{new_description}\"\n\n"
            f"NEARBY EXISTING COMPLAINTS:\n{candidates_text}\n\n"
            "Return a JSON object with:\n"
            "- is_duplicate: boolean\n"
            "- matched_complaint_id: integer ID of duplicate or null\n"
            "- confidence: float from 0.0 to 1.0\n"
            "- reason: short explanation\n"
            "Return ONLY raw JSON."
        )

        response = model.generate_content(
            prompt,
            generation_config={"response_mime_type": "application/json", "temperature": 0.1}
        )

        if response and response.text:
            data = json.loads(response.text.strip())
            return {
                "is_duplicate": bool(data.get("is_duplicate", False)),
                "matched_complaint_id": data.get("matched_complaint_id"),
                "confidence": float(data.get("confidence", 0.8)),
                "reason": data.get("reason", "Semantic duplicate detected."),
            }
    except Exception as e:
        logger.error(f"Error in check_duplicate: {e}")

    return {"is_duplicate": False, "matched_complaint_id": None, "confidence": 0.0, "reason": ""}


# --- 3. MULTILINGUAL TRANSLATION ---
def translate_text(text: str, target_lang: str = "en") -> str:
    """
    Translates input text (e.g. Hindi, Marathi, etc.) to English or requested target language.
    """
    if not text or len(text.strip()) == 0:
        return text

    # If already mostly ASCII English, avoid API call
    ascii_chars = sum(1 for c in text if ord(c) < 128)
    if ascii_chars / len(text) > 0.95 and target_lang == "en":
        return text

    if not GEMINI_API_KEY:
        return text

    try:
        model = get_model("flash")
        prompt = (
            f"Translate the following user text into clear, fluent {target_lang}. "
            "Preserve specific names, street locations, and civic terminology accurately. "
            "Return ONLY the translated text.\n\n"
            f"Text: \"{text}\""
        )
        response = model.generate_content(prompt, generation_config={"temperature": 0.2})
        if response and response.text:
            return response.text.strip().strip('"')
    except Exception as e:
        logger.error(f"Error in translate_text: {e}")

    return text


# --- 4. PROGRESS REPORT SUMMARIZATION ---
def summarize_progress_note(raw_note: str, progress_percent: float, fund_utilized: float) -> str:
    """
    Produces a professional single-paragraph executive summary from rough officer inspection notes.
    """
    fallback = (
        f"Site inspection recorded: Physical completion reached {progress_percent}% with cumulative "
        f"disbursement of ₹{fund_utilized:,.2f}. {raw_note or 'Works progressing per scheduled milestones.'}"
    )

    if not GEMINI_API_KEY or not raw_note:
        return fallback

    try:
        model = get_model("flash")
        prompt = (
            "You are an executive municipal engineer. Convert this field officer's rough inspection note into a crisp, professional, 1-2 sentence executive summary for public audit.\n\n"
            f"Physical Progress: {progress_percent}%\n"
            f"Cumulative Funds Disbursed: ₹{fund_utilized:,.2f}\n"
            f"Officer's Rough Note: \"{raw_note}\"\n\n"
            "Return ONLY the professional executive summary paragraph."
        )
        response = model.generate_content(prompt, generation_config={"temperature": 0.3})
        if response and response.text:
            return response.text.strip()
    except Exception as e:
        logger.error(f"Error in summarize_progress_note: {e}")

    return fallback


# --- 5. RESOLUTION QUALITY CHECK (BEFORE vs AFTER) ---
def compare_resolution_photos(
    before_image_bytes: Optional[bytes],
    after_image_bytes: Optional[bytes],
    complaint_description: str,
) -> Dict[str, Any]:
    """
    Compares before and after photos to judge whether the grievance is genuinely resolved.
    """
    fallback = {
        "resolved_confidence": 0.85,
        "ai_assessment": "Resolution submitted with ground documentation.",
        "flags_concern": False,
    }

    if not GEMINI_API_KEY or not after_image_bytes:
        return fallback

    try:
        model = get_model("flash")
        prompt = (
            "You are an AI quality assurance auditor for municipal works. "
            f"A complaint was lodged stating: \"{complaint_description}\".\n"
            "The field officer has submitted a resolution photo. Judge whether the issue appears fixed, or if the photo is irrelevant/unclear/unresolved.\n"
            "Return JSON with keys:\n"
            "- resolved_confidence: float (0.0 to 1.0)\n"
            "- ai_assessment: 1-sentence verification finding\n"
            "- flags_concern: boolean (true if the issue looks unresolved, fake, or unrelated)\n"
            "Return ONLY raw JSON."
        )

        contents = [prompt]
        if before_image_bytes:
            contents.append({"mime_type": "image/jpeg", "data": before_image_bytes})
        contents.append({"mime_type": "image/jpeg", "data": after_image_bytes})

        response = model.generate_content(
            contents,
            generation_config={"response_mime_type": "application/json", "temperature": 0.2}
        )

        if response and response.text:
            data = json.loads(response.text.strip())
            return {
                "resolved_confidence": float(data.get("resolved_confidence", 0.85)),
                "ai_assessment": data.get("ai_assessment", "Resolution verified by AI."),
                "flags_concern": bool(data.get("flags_concern", False)),
            }
    except Exception as e:
        logger.error(f"Error in compare_resolution_photos: {e}")

    return fallback


# --- 6. ANOMALY EXPLANATION IN NATURAL LANGUAGE ---
def explain_anomaly(flag_type: str, details_json: str, project_or_officer_context: Dict[str, Any]) -> str:
    """
    Generates human-readable natural language diagnosis and remediation advice for anomaly flags.
    """
    fallback = f"Automated risk flag [{flag_type.replace('_', ' ').title()}]: Discrepancy identified in financial or operational timeline. Administrative audit recommended."

    if not GEMINI_API_KEY:
        return fallback

    try:
        model = get_model("flash")
        prompt = (
            "You are a public auditor explaining a municipal risk flag to government executives in crisp, professional English.\n\n"
            f"Flag Type: {flag_type}\n"
            f"Diagnostic Data: {details_json}\n"
            f"Context: {json.dumps(project_or_officer_context)}\n\n"
            "Write a 2-3 sentence explanation covering: (1) what exact divergence triggered this flag, (2) potential risk implications (e.g. fund misuse, reporting bottleneck), and (3) immediate recommended administrative action.\n"
            "Return ONLY the explanation text."
        )
        response = model.generate_content(prompt, generation_config={"temperature": 0.3})
        if response and response.text:
            return response.text.strip()
    except Exception as e:
        logger.error(f"Error in explain_anomaly: {e}")

    return fallback


# --- 7. DISTRICT-LEVEL INSIGHT GENERATION ---
def generate_district_insight(district_name: str, stats: Dict[str, Any]) -> str:
    """
    Generates a weekly narrative executive summary for a district using gemini-2.5-pro / flash.
    """
    fallback = (
        f"{district_name} District demonstrates an active civic health score of {stats.get('health_score', 100)}/100. "
        f"A total of {stats.get('total_projects', 0)} development schemes are underway with {stats.get('total_complaints', 0)} grievances recorded. "
        f"Resolution velocity stands at {stats.get('resolution_rate', 80)}%."
    )

    if not GEMINI_API_KEY:
        return fallback

    try:
        model = get_model("pro")
        prompt = (
            f"You are the Chief Civic Intelligence Officer for {district_name} district. "
            "Write an authoritative, insightful 2-paragraph executive briefing for the State Administration based on these metrics:\n\n"
            f"District Data:\n{json.dumps(stats, indent=2)}\n\n"
            "Structure the briefing with:\n"
            "1. Executive Overview & Health Index Assessment\n"
            "2. Critical Bottlenecks & Strategic Action Plan for Wards & Field Officers\n"
            "Keep the tone sharp, data-driven, and actionable."
        )

        response = model.generate_content(prompt, generation_config={"temperature": 0.4})
        if response and response.text:
            return response.text.strip()
    except Exception as e:
        logger.error(f"Error in generate_district_insight: {e}")

    return fallback


# --- 8. PREDICTIVE PROJECT RISK SCORING ---
def predict_project_risk(project_features: Dict[str, Any]) -> Dict[str, Any]:
    """
    Computes a predictive risk score (0-100) and extracts top qualitative risk factors via Gemini.
    """
    allocated = project_features.get("budget_allocated", 1) or 1
    utilized = project_features.get("budget_utilized", 0) or 0
    progress = project_features.get("progress_percent", 0) or 0
    open_complaints = project_features.get("open_complaints_count", 0) or 0
    days_stagnant = project_features.get("days_since_last_log", 10) or 10

    # Mathematical base risk calculation
    fund_ratio = (utilized / allocated) * 100.0
    divergence = max(0.0, fund_ratio - progress)
    
    base_score = 15.0
    base_score += min(45.0, divergence * 0.8)
    base_score += min(20.0, open_complaints * 6.0)
    if days_stagnant > 30 and progress < 100:
        base_score += min(20.0, (days_stagnant - 30) * 0.5)

    risk_score = int(min(100, max(5, round(base_score))))
    risk_level = "High" if risk_score >= 65 else "Medium" if risk_score >= 35 else "Low"

    fallback_factors = []
    if fund_ratio > 80 and progress < 50:
        fallback_factors.append(f"High fund consumption ({round(fund_ratio)}%) outpaces physical progress ({progress}%)")
    if open_complaints > 0:
        fallback_factors.append(f"{open_complaints} unresolved citizen grievance(s) registered against scheme")
    if days_stagnant > 20 and progress < 100:
        fallback_factors.append(f"No inspection progress recorded for {days_stagnant} consecutive days")
    if not fallback_factors:
        fallback_factors.append("Project milestones and fund disbursements align within target parameters.")

    result = {
        "risk_score": risk_score,
        "risk_level": risk_level,
        "risk_factors": fallback_factors,
    }

    if not GEMINI_API_KEY:
        return result

    try:
        model = get_model("flash")
        prompt = (
            "Analyze the risk metrics of this public development scheme:\n\n"
            f"Project: {project_features.get('title')}\n"
            f"Allocated Budget: ₹{allocated}\n"
            f"Disbursed Funds: ₹{utilized} ({round(fund_ratio, 1)}%)\n"
            f"Physical Progress: {progress}%\n"
            f"Open Grievances: {open_complaints}\n"
            f"Days Since Last Inspection Log: {days_stagnant}\n\n"
            "Return JSON with:\n"
            "- risk_factors: list of 2-3 concise bullet points identifying specific risks or operational strengths\n"
            "- recommendation: 1-sentence action recommendation\n"
            "Return ONLY raw JSON."
        )

        response = model.generate_content(
            prompt,
            generation_config={"response_mime_type": "application/json", "temperature": 0.2}
        )

        if response and response.text:
            data = json.loads(response.text.strip())
            factors = data.get("risk_factors", [])
            if factors and isinstance(factors, list):
                result["risk_factors"] = factors
            if data.get("recommendation"):
                result["recommendation"] = data.get("recommendation")
    except Exception as e:
        logger.error(f"Error in predict_project_risk: {e}")

    return result


# --- 9. ROLE-AWARE GROUNDED CHATBOT ASSISTANT ---
_user_rate_limits: Dict[str, List[float]] = {}


def check_rate_limit(user_identifier: str, max_requests: int = 25, window_seconds: int = 3600) -> bool:
    now = time.time()
    if user_identifier not in _user_rate_limits:
        _user_rate_limits[user_identifier] = []
    
    _user_rate_limits[user_identifier] = [
        t for t in _user_rate_limits[user_identifier] if now - t < window_seconds
    ]

    if len(_user_rate_limits[user_identifier]) >= max_requests:
        return False

    _user_rate_limits[user_identifier].append(now)
    return True


def generate_chat_reply(
    message: str,
    role: str,
    user_context: Dict[str, Any],
    db_context: Dict[str, Any],
) -> str:
    """
    Grounded role-aware AI assistant utilizing Gemini with live database context injection.
    """
    role = (role or "citizen").lower()

    system_instructions = {
        "citizen": (
            "You are the Smart Governance Citizen Assistant. You help citizens track their grievances, understand local scheme progress, and lodge new complaints. "
            "Be empathetic, concise, and helpful. Answer in the same language as the citizen (English, Hindi, etc.). "
            "Use the provided GROUNDING DATA to answer factually. Do not make up fake ticket numbers or statuses."
        ),
        "officer": (
            "You are the Smart Governance Field Operations Assistant. You assist officers with grievance remediation workflows, SLA compliance, and progress note summarization. "
            "Be professional, precise, and operational. Refer directly to their assigned tickets in the GROUNDING DATA."
        ),
        "government": (
            "You are the Smart Governance Executive Intelligence Assistant for Senior Administrators. You provide high-level briefings on district health scores, anomaly diagnosis, and contractor accountability. "
            "Be authoritative, analytical, and data-backed using the provided GROUNDING DATA."
        ),
    }

    instruction = system_instructions.get(role, system_instructions["citizen"])

    fallback_replies = {
        "citizen": "I am here to help you track your complaints and inspect local development projects. How can I assist you today?",
        "officer": "I can help you prioritize high-severity grievances and log verified inspection milestones.",
        "government": "I am monitoring district health scoring and automated anomaly surveillance flags across all jurisdictions.",
    }

    if not GEMINI_API_KEY:
        return fallback_replies.get(role, "Smart Governance AI Assistant is online.")

    try:
        model = get_model("flash")
        prompt = (
            f"SYSTEM INSTRUCTION: {instruction}\n\n"
            f"USER METADATA: Name={user_context.get('name')}, District={user_context.get('district_name')}, Role={role}\n\n"
            f"LIVE DATABASE GROUNDING DATA:\n{json.dumps(db_context, indent=2)}\n\n"
            f"USER QUERY: \"{message}\"\n\n"
            "Provide a helpful, direct, and conversational answer:"
        )

        response = model.generate_content(prompt, generation_config={"temperature": 0.4})
        if response and response.text:
            return response.text.strip()
    except Exception as e:
        logger.error(f"Error in generate_chat_reply: {e}")

    return fallback_replies.get(role, "I am processing your request. Please try again in a moment.")


def generate_global_overview_briefing(stats_data: Dict[str, Any]) -> str:
    """
    Generates a high-level executive cross-district morning briefing narrative
    summarizing state-wide civic health, infrastructure momentum, and critical attention areas.
    """
    total_districts = stats_data.get("total_districts", 0)
    avg_health = stats_data.get("avg_health_score", 85.0)
    total_projects = stats_data.get("total_projects", 0)
    total_complaints = stats_data.get("total_complaints", 0)
    resolved_complaints = stats_data.get("resolved_complaints", 0)
    unresolved_anomalies = stats_data.get("unresolved_anomalies", 0)
    critical_districts = stats_data.get("critical_districts", [])

    res_pct = round((resolved_complaints / total_complaints * 100), 1) if total_complaints else 90.0

    critical_str = f", with {', '.join(critical_districts)} requiring priority field oversight" if critical_districts else ""

    fallback_text = (
        f"District performance remains stable across all {total_districts} administrative jurisdictions with an aggregate health index of {avg_health}%. "
        f"State-wide infrastructure execution tracks {total_projects} active public schemes, achieving a {res_pct}% citizen grievance resolution rate. "
        f"{unresolved_anomalies} operational anomaly flags are under active remediation{critical_str}. "
        "Overall civic trust and public project delivery momentum hold steady."
    )

    if not GEMINI_API_KEY:
        return fallback_text

    try:
        model = get_model("pro")
        prompt = (
            "You are the Chief AI Intelligence Advisor for the State Government Administration (CivicTrust Platform).\n"
            "Generate a crisp, authoritative, 3-4 sentence executive morning briefing for Senior Leadership.\n"
            "Synthesize the following cross-district performance metrics:\n"
            f"{json.dumps(stats_data, indent=2)}\n\n"
            "Requirements:\n"
            "- Professional, high-trust civic tech tone.\n"
            "- Highlight key state-wide trends, resolution velocity, and mention any lagging districts.\n"
            "- Keep length between 60 to 90 words. Do not use markdown headers or bullet points."
        )

        response = model.generate_content(prompt, generation_config={"temperature": 0.3})
        if response and response.text:
            return response.text.strip()
    except Exception as e:
        logger.error(f"Error in generate_global_overview_briefing: {e}")

    return fallback_text

