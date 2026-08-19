import datetime
from sqlalchemy.orm import Session
from database import SessionLocal, engine, Base
import models
import auth
import anomaly_engine
from services import gemini_service


def seed_database():
    print("[*] Resetting and Initializing Smart Governance Database...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db: Session = SessionLocal()
    try:
        # 1. Create Districts
        print("[+] Seeding Districts...")
        districts_data = [
            {"name": "Pune", "state": "Maharashtra"},
            {"name": "Varanasi", "state": "Uttar Pradesh"},
            {"name": "Jaipur", "state": "Rajasthan"},
        ]
        districts = {}
        for d_info in districts_data:
            d = models.District(name=d_info["name"], state=d_info["state"], health_score=100.0)
            db.add(d)
            db.commit()
            db.refresh(d)
            districts[d.name] = d

        # 2. Create Users
        print("[+] Seeding Users (Government Admin, Officers, Citizens)...")
        # Admin
        admin = models.User(
            name="Principal Secretary Verma",
            email="admin@gov.in",
            password_hash=auth.hash_password("admin123"),
            role="government",
            district_id=None,
            ward=None,
            phone="+91 98111 00001",
        )
        db.add(admin)

        # Officers (9 total, 3 per district)
        officers_info = [
            # Pune
            {"name": "Executive Eng. Rajesh Deshmukh", "email": "officer.pune1@gov.in", "district": "Pune", "ward": "Ward 1-5", "phone": "+91 98220 11001"},
            {"name": "Municipal Officer Sneha Kulkarni", "email": "officer.pune2@gov.in", "district": "Pune", "ward": "Ward 6-10", "phone": "+91 98220 11002"},
            {"name": "Assistant Eng. Anand Joshi", "email": "officer.pune3@gov.in", "district": "Pune", "ward": "Ward 11-15", "phone": "+91 98220 11003"},
            # Varanasi
            {"name": "Chief Project Officer Manoj Pandey", "email": "officer.varanasi1@gov.in", "district": "Varanasi", "ward": "Ward 1-6", "phone": "+91 94150 22001"},
            {"name": "Sanitation Officer Rekha Gupta", "email": "officer.varanasi2@gov.in", "district": "Varanasi", "ward": "Ward 7-12", "phone": "+91 94150 22002"},
            {"name": "Water Works Eng. Alok Tripathi", "email": "officer.varanasi3@gov.in", "district": "Varanasi", "ward": "Ward 13-18", "phone": "+91 94150 22003"},
            # Jaipur
            {"name": "PWD Officer Vikram Singh Rathore", "email": "officer.jaipur1@gov.in", "district": "Jaipur", "ward": "Ward 1-5", "phone": "+91 94140 33001"},
            {"name": "Urban Development Officer Sunita Meena", "email": "officer.jaipur2@gov.in", "district": "Jaipur", "ward": "Ward 6-10", "phone": "+91 94140 33002"},
            {"name": "Junior Eng. Rameshwar Sharma", "email": "officer.jaipur3@gov.in", "district": "Jaipur", "ward": "Ward 11-16", "phone": "+91 94140 33003"},
        ]
        officers = []
        for o_info in officers_info:
            o = models.User(
                name=o_info["name"],
                email=o_info["email"],
                password_hash=auth.hash_password("officer123"),
                role="officer",
                district_id=districts[o_info["district"]].id,
                ward=o_info["ward"],
                phone=o_info["phone"],
            )
            db.add(o)
            officers.append(o)
        db.commit()

        # Citizens removed - Citizen panel is now fully public (no citizen accounts needed)

        # 3. Create Projects (15 total, 5 per district)
        print("[+] Seeding Civic Projects & Multi-Stage Fund Logs...")
        projects_data = [
            # Pune Projects
            {
                "title": "Shivajinagar Underground Stormwater Drainage System",
                "description": "Comprehensive stormwater drain network construction across 4.2 km in Shivajinagar to prevent monsoon waterlogging.",
                "district": "Pune", "ward": "Ward 4", "budget_allocated": 7500000.0, "budget_utilized": 6800000.0,
                "contractor": "Mahalaxmi Infra Constr. Pvt Ltd", "status": "ongoing", "progress_percent": 42.0, # High fund (90.6%) vs Low progress (42%) -> ANOMALY 1!
                "start_days_ago": 120, "end_days_future": 60, "officer_idx": 0,
                "lat": 18.5308, "lng": 73.8475,
                "logs": [
                    {"pct": 15.0, "fund": 2000000.0, "days_ago": 90, "note": "Initial excavation and utility clearance completed along JM Road."},
                    {"pct": 30.0, "fund": 4500000.0, "days_ago": 50, "note": "Precast RCC hume pipes delivery and laying commenced."},
                    {"pct": 42.0, "fund": 6800000.0, "days_ago": 12, "note": "Substantial contractor mobilization funds disbursed. Awaiting chamber fittings."},
                ]
            },
            {
                "title": "Kothrud LED Smart Street Lighting Overhaul",
                "description": "Conversion of 1,200 conventional sodium vapor lamps into IoT-enabled smart dimmable LED lights with centralized feeder automation.",
                "district": "Pune", "ward": "Ward 2", "budget_allocated": 2800000.0, "budget_utilized": 2800000.0,
                "contractor": "Surya Powertech Enterprises", "status": "completed", "progress_percent": 100.0, # Completed project with open complaint -> ANOMALY 2!
                "start_days_ago": 80, "end_days_future": -10, "officer_idx": 1,
                "lat": 18.5074, "lng": 73.8077,
                "logs": [
                    {"pct": 50.0, "fund": 1400000.0, "days_ago": 55, "note": "Sector 1 & 2 pole replacements and cabling completed."},
                    {"pct": 100.0, "fund": 2800000.0, "days_ago": 10, "note": "Final commissioning and smart control gateway synchronization verified."},
                ]
            },
            {
                "title": "Hadapsar Flyover Junction Road Widening",
                "description": "Widening of 2.8 km corridor from 2-lane to 4-lane with pedestrian footpaths and median landscaping.",
                "district": "Pune", "ward": "Ward 8", "budget_allocated": 12500000.0, "budget_utilized": 6000000.0,
                "contractor": "Apex Construction Corp", "status": "ongoing", "progress_percent": 55.0,
                "start_days_ago": 100, "end_days_future": 120, "officer_idx": 0,
                "lat": 18.5089, "lng": 73.9260,
                "logs": [
                    {"pct": 25.0, "fund": 3000000.0, "days_ago": 70, "note": "Demolition of encroached structures and subgrade compaction."},
                    {"pct": 55.0, "fund": 6000000.0, "days_ago": 20, "note": "Wet mix macadam laying and curb stone fixing in progress."},
                ]
            },
            {
                "title": "Baner Municipal Solid Waste Segregation Plant",
                "description": "Installation of 50 TPD automated wet and dry waste segregation facility with organic bio-methanation unit.",
                "district": "Pune", "ward": "Ward 12", "budget_allocated": 9500000.0, "budget_utilized": 9100000.0,
                "contractor": "EcoClean Technologies India", "status": "completed", "progress_percent": 100.0,
                "start_days_ago": 150, "end_days_future": -5, "officer_idx": 2,
                "lat": 18.5590, "lng": 73.7868,
                "logs": [
                    {"pct": 40.0, "fund": 3800000.0, "days_ago": 110, "note": "Civil building shed erection completed."},
                    {"pct": 80.0, "fund": 7600000.0, "days_ago": 45, "note": "Trommel screen machinery and conveyor assembly installed."},
                    {"pct": 100.0, "fund": 9100000.0, "days_ago": 5, "note": "Trial run operationalized. Facility handed over to municipal staff."},
                ]
            },
            {
                "title": "Viman Nagar Community Primary Healthcare Clinic",
                "description": "Modernization of maternal and child healthcare ward with solar backup and digital telemedicine booth.",
                "district": "Pune", "ward": "Ward 3", "budget_allocated": 4200000.0, "budget_utilized": 1000000.0,
                "contractor": "Sahyadri Health Infra", "status": "ongoing", "progress_percent": 25.0,
                "start_days_ago": 40, "end_days_future": 90, "officer_idx": 1,
                "lat": 18.5679, "lng": 73.9143,
                "logs": [
                    {"pct": 25.0, "fund": 1000000.0, "days_ago": 15, "note": "Internal partition masonry and electrical rough-in completed."},
                ]
            },

            # Varanasi Projects
            {
                "title": "Assi Ghat to Dashashwamedh Heritage Walk Pavement",
                "description": "Rehabilitation of heritage stone pathway with anti-skid red sandstone cobbles and heritage bollards.",
                "district": "Varanasi", "ward": "Ward 1", "budget_allocated": 8800000.0, "budget_utilized": 8200000.0,
                "contractor": "Kashi Heritage Builders Ltd", "status": "ongoing", "progress_percent": 45.0, # High fund (93.1%) vs Low progress (45%) -> ANOMALY 3!
                "start_days_ago": 140, "end_days_future": 45, "officer_idx": 3,
                "lat": 25.2890, "lng": 83.0068,
                "logs": [
                    {"pct": 20.0, "fund": 2500000.0, "days_ago": 100, "note": "Old concrete removal and sub-base grading completed."},
                    {"pct": 35.0, "fund": 5500000.0, "days_ago": 60, "note": "Sandstone slab procurement and sample laying near Assi."},
                    {"pct": 45.0, "fund": 8200000.0, "days_ago": 15, "note": "Advance payment made for remaining heritage masonry blocks."},
                ]
            },
            {
                "title": "Godowlia Market Underground Sewage Deep Line",
                "description": "Trenchless micro-tunneling for 3.5 km trunk sewer line to prevent overflows in narrow market alleys.",
                "district": "Varanasi", "ward": "Ward 5", "budget_allocated": 11000000.0, "budget_utilized": 5500000.0,
                "contractor": "Ganga Waterways Infra", "status": "ongoing", "progress_percent": 50.0,
                "start_days_ago": 90, "end_days_future": 90, "officer_idx": 5,
                "lat": 25.3109, "lng": 83.0076,
                "logs": [
                    {"pct": 25.0, "fund": 2800000.0, "days_ago": 65, "note": "Jacking pit excavation and pipe thrusting initialized."},
                    {"pct": 50.0, "fund": 5500000.0, "days_ago": 25, "note": "Crossed major market intersection without surface traffic disruption."},
                ]
            },
            {
                "title": "BHU Road Solar Rooftop Feeder Grid",
                "description": "500 kW grid-tied solar photovoltaic installation on 6 municipal administrative buildings.",
                "district": "Varanasi", "ward": "Ward 9", "budget_allocated": 3600000.0, "budget_utilized": 3600000.0,
                "contractor": "Urja Clean Power Systems", "status": "completed", "progress_percent": 100.0,
                "start_days_ago": 70, "end_days_future": -15, "officer_idx": 3,
                "lat": 25.2677, "lng": 82.9913,
                "logs": [
                    {"pct": 60.0, "fund": 2000000.0, "days_ago": 45, "note": "Solar panel mounting structures and modules fixed."},
                    {"pct": 100.0, "fund": 3600000.0, "days_ago": 15, "note": "Grid net-metering synchronization and testing completed."},
                ]
            },
            {
                "title": "Sigra Community Hospital Expansion Block",
                "description": "Construction of new 30-bed emergency care block with dedicated oxygen pipeline plant.",
                "district": "Varanasi", "ward": "Ward 3", "budget_allocated": 14000000.0, "budget_utilized": 9800000.0,
                "contractor": "Purvanchal Nirman Nigam", "status": "ongoing", "progress_percent": 70.0,
                "start_days_ago": 130, "end_days_future": 60, "officer_idx": 4,
                "lat": 25.3150, "lng": 82.9850,
                "logs": [
                    {"pct": 35.0, "fund": 4500000.0, "days_ago": 90, "note": "RCC foundation and column casting up to first floor."},
                    {"pct": 70.0, "fund": 9800000.0, "days_ago": 20, "note": "Roof slab casted and plumbing installation in progress."},
                ]
            },
            {
                "title": "Sarnath Tourism Amenities & Public Restroom Hubs",
                "description": "Construction of 4 eco-friendly public sanitation complex blocks with disabled access ramps.",
                "district": "Varanasi", "ward": "Ward 7", "budget_allocated": 2200000.0, "budget_utilized": 2100000.0,
                "contractor": "Buddha Heritage Works", "status": "completed", "progress_percent": 100.0,
                "start_days_ago": 85, "end_days_future": -5, "officer_idx": 4,
                "lat": 25.3811, "lng": 83.0214,
                "logs": [
                    {"pct": 50.0, "fund": 1100000.0, "days_ago": 50, "note": "Structural brickwork and sanitary fittings installation."},
                    {"pct": 100.0, "fund": 2100000.0, "days_ago": 5, "note": "Sanitary fixtures, lighting and landscape finishing verified."},
                ]
            },

            # Jaipur Projects
            {
                "title": "MI Road Heritage Corridor Cycle & Pedestrian Track",
                "description": "Creation of segregated 3-meter wide non-motorized transport corridor with permeable paver tiles.",
                "district": "Jaipur", "ward": "Ward 2", "budget_allocated": 6400000.0, "budget_utilized": 3800000.0,
                "contractor": "PinkCity Infrastructure Ltd", "status": "ongoing", "progress_percent": 60.0,
                "start_days_ago": 100, "end_days_future": 50, "officer_idx": 6,
                "lat": 26.9180, "lng": 75.8050,
                "logs": [
                    {"pct": 30.0, "fund": 1800000.0, "days_ago": 70, "note": "Road edge curbing and sub-base leveling completed."},
                    {"pct": 60.0, "fund": 3800000.0, "days_ago": 18, "note": "Paver block laying and painted signage underway."},
                ]
            },
            {
                "title": "Mansarovar Sector 5 Clean Drinking Water Booster Station",
                "description": "Installation of 2.5 MLD inline pumping booster with automated SCADA telemetry for equal pressure distribution.",
                "district": "Jaipur", "ward": "Ward 6", "budget_allocated": 4800000.0, "budget_utilized": 4800000.0,
                "contractor": "Marwar Water Works Co", "status": "completed", "progress_percent": 100.0, # Completed with open complaint -> ANOMALY 4!
                "start_days_ago": 95, "end_days_future": -20, "officer_idx": 8,
                "lat": 26.8550, "lng": 75.7680,
                "logs": [
                    {"pct": 50.0, "fund": 2400000.0, "days_ago": 60, "note": "Civil pump room and suction reservoir completed."},
                    {"pct": 100.0, "fund": 4800000.0, "days_ago": 20, "note": "Dual booster pumps and electrical control panel commissioned."},
                ]
            },
            {
                "title": "Vaishali Nagar Underground Cable Ducting",
                "description": "Conversion of dangling overhead low-tension power cables into underground HDPE ducting.",
                "district": "Jaipur", "ward": "Ward 10", "budget_allocated": 8500000.0, "budget_utilized": 4200000.0,
                "contractor": "Raj Powerline Constr.", "status": "ongoing", "progress_percent": 50.0,
                "start_days_ago": 75, "end_days_future": 75, "officer_idx": 7,
                "lat": 26.9020, "lng": 75.7420,
                "logs": [
                    {"pct": 25.0, "fund": 2100000.0, "days_ago": 50, "note": "Horizontal directional drilling and conduit pulling in Sector A."},
                    {"pct": 50.0, "fund": 4200000.0, "days_ago": 15, "note": "Feeder pillar box installations and cable jointing."},
                ]
            },
            {
                "title": "Malviya Nagar Automated Waste Collection Bins",
                "description": "Deployment of 60 underground hydraulic refuse collection containers with fill-level ultrasonic IoT sensors.",
                "district": "Jaipur", "ward": "Ward 4", "budget_allocated": 5200000.0, "budget_utilized": 3900000.0,
                "contractor": "CleanTech Urban Systems", "status": "ongoing", "progress_percent": 75.0,
                "start_days_ago": 110, "end_days_future": 30, "officer_idx": 7,
                "lat": 26.8520, "lng": 75.8200,
                "logs": [
                    {"pct": 40.0, "fund": 2000000.0, "days_ago": 75, "note": "Pit excavations and reinforced concrete encasements built."},
                    {"pct": 75.0, "fund": 3900000.0, "days_ago": 22, "note": "Container housings placed and sensor telemetry active."},
                ]
            },
            {
                "title": "Jagatpura Public Sports Complex & Jogging Track",
                "description": "Development of synthetic running track, open gymnasium, and solar lighting in community park.",
                "district": "Jaipur", "ward": "Ward 8", "budget_allocated": 7000000.0, "budget_utilized": 6800000.0,
                "contractor": "Thar Sports Infra Ltd", "status": "completed", "progress_percent": 100.0,
                "start_days_ago": 130, "end_days_future": -10, "officer_idx": 6,
                "lat": 26.8285, "lng": 75.8654,
                "logs": [
                    {"pct": 45.0, "fund": 3000000.0, "days_ago": 85, "note": "Base grading, drainage layer and asphalt base laid."},
                    {"pct": 100.0, "fund": 6800000.0, "days_ago": 10, "note": "EPDM rubber top coat applied and sports equipment mounted."},
                ]
            },
        ]

        now = datetime.datetime.utcnow()
        created_projects = []
        for p_data in projects_data:
            assigned_off = officers[p_data["officer_idx"]]
            p = models.Project(
                title=p_data["title"],
                description=p_data["description"],
                district_id=districts[p_data["district"]].id,
                ward=p_data["ward"],
                budget_allocated=p_data["budget_allocated"],
                budget_utilized=p_data["budget_utilized"],
                contractor_name=p_data["contractor"],
                status=p_data["status"],
                progress_percent=p_data["progress_percent"],
                latitude=p_data.get("lat"),
                longitude=p_data.get("lng"),
                start_date=now - datetime.timedelta(days=p_data["start_days_ago"]),
                expected_end_date=now + datetime.timedelta(days=p_data["end_days_future"]),
                created_by=assigned_off.id,
                created_at=now - datetime.timedelta(days=p_data["start_days_ago"]),
            )
            db.add(p)
            db.commit()
            db.refresh(p)
            created_projects.append(p)

            # Add progress logs
            for log_data in p_data["logs"]:
                ai_sum = (
                    f"Physical execution achieved {log_data['pct']}% with cumulative disbursement of "
                    f"₹{log_data['fund']:,.2f}. {log_data['note']}"
                )
                log = models.ProgressLog(
                    project_id=p.id,
                    officer_id=assigned_off.id,
                    progress_percent=log_data["pct"],
                    fund_utilized_at_log=log_data["fund"],
                    note=log_data["note"],
                    ai_summary=ai_sum,
                    photo_url=None,
                    created_at=now - datetime.timedelta(days=log_data["days_ago"]),
                )
                db.add(log)
            db.commit()

        # 4. Create Complaints (24 diverse complaints)
        print("[+] Seeding Citizen Complaints with AI Annotations...")
        complaints_data = [
            # Pune complaints
            {
                "citizen_idx": 0, "project_idx": 0, "category": "roads",
                "description": "Deep trench left unbarricaded for Shivajinagar drainage project causing severe traffic jam and bike skidding risk.",
                "status": "in_progress", "lat": 18.5308, "lng": 73.8475, "days_ago": 18, "officer_idx": 0,
                "ai_severity": "high", "ai_detected_issue": "Hazardous open excavation on arterial road without barricades.",
            },
            {
                "citizen_idx": 1, "project_idx": 1, "category": "electricity",
                "description": "Streetlights flickering continuously and 3 poles in Kothrud lane are dead even though project shows completed!",
                "status": "submitted", "lat": 18.5074, "lng": 73.8077, "days_ago": 12, "officer_idx": 1,
                "ai_severity": "medium", "ai_detected_issue": "Non-functional streetlight luminaires in residential lane.",
            },
            {
                "citizen_idx": 2, "project_idx": 2, "category": "roads",
                "description": "Debris and construction material blocking service lane near Hadapsar flyover bridge.",
                "status": "under_review", "lat": 18.5089, "lng": 73.9260, "days_ago": 8, "officer_idx": 0,
                "ai_severity": "medium", "ai_detected_issue": "Construction debris obstruction on service road.",
            },
            {
                "citizen_idx": 3, "project_idx": 3, "category": "sanitation",
                "description": "Garbage dumping near Baner park entrance needs urgent clearance.",
                "status": "resolved", "lat": 18.5590, "lng": 73.7868, "days_ago": 25, "resolved_days_ago": 5, "officer_idx": 2,
                "remarks": "Solid waste cleared by local sanitation team and signage installed.",
                "ai_severity": "low", "ai_detected_issue": "Illegal municipal waste accumulation at public entrance.",
            },
            {
                "citizen_idx": 4, "project_idx": None, "category": "water",
                "description": "Drinking water supply pipeline cracked near Shivaji Chowk, clean water overflowing into drain.",
                "status": "resolved", "lat": 18.5204, "lng": 73.8567, "days_ago": 14, "resolved_days_ago": 2, "officer_idx": 1,
                "remarks": "Pipeline section replaced and pressure restored.",
                "ai_severity": "high", "ai_detected_issue": "Major potable water pipeline breach causing water loss.",
            },
            {
                "citizen_idx": 5, "project_idx": 0, "category": "water",
                "description": "Drainage overflow during light showers due to blocked culvert near college corner.",
                "status": "in_progress", "lat": 18.5312, "lng": 73.8450, "days_ago": 9, "officer_idx": 0,
                "ai_severity": "medium", "ai_detected_issue": "Culvert blockage causing localized rainwater stagnation.",
            },
            {
                "citizen_idx": 0, "project_idx": None, "category": "sanitation",
                "description": "Public garbage bin overflowing near vegetable market for over 4 days.",
                "status": "submitted", "lat": 18.5250, "lng": 73.8500, "days_ago": 4, "officer_idx": 1,
                "ai_severity": "medium", "ai_detected_issue": "Overflowing waste compactor in commercial zone.",
            },
            {
                "citizen_idx": 1, "project_idx": None, "category": "roads",
                "description": "Large potholes formed after pipeline trenching on Paud Road.",
                "status": "resolved", "lat": 18.5110, "lng": 73.8150, "days_ago": 30, "resolved_days_ago": 10, "officer_idx": 0,
                "remarks": "Bitumen patch work completed.",
                "ai_severity": "high", "ai_detected_issue": "Asphalt depression and road surface degradation.",
            },

            # Varanasi complaints
            {
                "citizen_idx": 6, "project_idx": 5, "category": "roads",
                "description": "Stone slabs loose near Assi Ghat steps posing tripping hazard for senior pilgrims.",
                "status": "in_progress", "lat": 25.2890, "lng": 83.0068, "days_ago": 15, "officer_idx": 3,
                "ai_severity": "high", "ai_detected_issue": "Loose heritage cobblestones along ghat walkway.",
            },
            {
                "citizen_idx": 7, "project_idx": 6, "category": "sanitation",
                "description": "Sewage water backflowing into shop basements in Godowlia market due to slow pipeline work.",
                "status": "under_review", "lat": 25.3109, "lng": 83.0076, "days_ago": 22, "officer_idx": 5,
                "ai_severity": "high", "ai_detected_issue": "Wastewater backflow into commercial properties.",
            },
            {
                "citizen_idx": 8, "project_idx": 7, "category": "electricity",
                "description": "Inverter box humming loudly and fluctuating voltage in administrative block.",
                "status": "resolved", "lat": 25.3340, "lng": 82.9750, "days_ago": 40, "resolved_days_ago": 15, "officer_idx": 3,
                "remarks": "Inverter grounding recalibrated and inspected.",
                "ai_severity": "low", "ai_detected_issue": "Electrical inverter noise and grounding impedance.",
            },
            {
                "citizen_idx": 9, "project_idx": 8, "category": "other",
                "description": "Patient ramp at Sigra hospital is slippery without rubber grip lining.",
                "status": "resolved", "lat": 25.3150, "lng": 82.9850, "days_ago": 18, "resolved_days_ago": 6, "officer_idx": 4,
                "remarks": "Anti-slip matting and railing reinforcement installed.",
                "ai_severity": "medium", "ai_detected_issue": "Hospital ramp surface slip hazard.",
            },
            {
                "citizen_idx": 10, "project_idx": None, "category": "water",
                "description": "Muddy tap water supplied for 3 consecutive mornings in Bhelupur.",
                "status": "submitted", "lat": 25.2950, "lng": 83.0010, "days_ago": 5, "officer_idx": 5,
                "ai_severity": "high", "ai_detected_issue": "Turbidity and contamination in municipal drinking supply.",
            },
            {
                "citizen_idx": 11, "project_idx": 6, "category": "roads",
                "description": "Dug up mud blocking pedestrian movement in main lane.",
                "status": "in_progress", "lat": 25.3120, "lng": 83.0060, "days_ago": 11, "officer_idx": 5,
                "ai_severity": "medium", "ai_detected_issue": "Pedestrian walkway obstructed by excavation spoil.",
            },
            {
                "citizen_idx": 6, "project_idx": None, "category": "electricity",
                "description": "High mast light near Dashashwamedh Ghat has 4 faulty bulbs.",
                "status": "resolved", "lat": 25.3080, "lng": 83.0100, "days_ago": 20, "resolved_days_ago": 8, "officer_idx": 3,
                "remarks": "LED array replaced.",
                "ai_severity": "low", "ai_detected_issue": "High mast lighting array luminaire burnout.",
            },
            {
                "citizen_idx": 7, "project_idx": None, "category": "sanitation",
                "description": "Open drain near school boundary needs concrete slab covering.",
                "status": "submitted", "lat": 25.3200, "lng": 82.9900, "days_ago": 6, "officer_idx": 4,
                "ai_severity": "high", "ai_detected_issue": "Uncovered drainage channel adjacent to primary school.",
            },

            # Jaipur complaints
            {
                "citizen_idx": 12, "project_idx": 10, "category": "roads",
                "description": "Cycle track divider bollards broken by speeding vehicles on MI Road.",
                "status": "in_progress", "lat": 26.9180, "lng": 75.8050, "days_ago": 16, "officer_idx": 6,
                "ai_severity": "medium", "ai_detected_issue": "Damaged delineator bollards along cycle track.",
            },
            {
                "citizen_idx": 13, "project_idx": 11, "category": "water",
                "description": "Water pressure in Mansarovar block 5 is still extremely low despite booster pump project completion!",
                "status": "under_review", "lat": 26.8550, "lng": 75.7680, "days_ago": 14, "officer_idx": 8,
                "ai_severity": "high", "ai_detected_issue": "Sub-optimal distribution hydraulic pressure post commissioning.",
            },
            {
                "citizen_idx": 14, "project_idx": 12, "category": "electricity",
                "description": "Electric cable exposed on pedestrian sidewalk near Vaishali nursery.",
                "status": "resolved", "lat": 26.9020, "lng": 75.7420, "days_ago": 28, "resolved_days_ago": 7, "officer_idx": 7,
                "remarks": "Conduit pipe fixed and buried 3 feet below pavement level.",
                "ai_severity": "high", "ai_detected_issue": "Exposed high-voltage conduit on pedestrian walkway.",
            },
            {
                "citizen_idx": 15, "project_idx": 13, "category": "sanitation",
                "description": "Hydraulic waste bin sensor malfunctioning, lid remaining stuck open.",
                "status": "under_review", "lat": 26.8600, "lng": 75.8150, "days_ago": 7, "officer_idx": 7,
                "ai_severity": "low", "ai_detected_issue": "Automated hydraulic compactor lid mechanism failure.",
            },
            {
                "citizen_idx": 16, "project_idx": None, "category": "water",
                "description": "Leakage in overhead public reservoir tank in Malviya Nagar.",
                "status": "submitted", "lat": 26.8520, "lng": 75.8200, "days_ago": 3, "officer_idx": 8,
                "ai_severity": "medium", "ai_detected_issue": "Structural seepage at elevated storage reservoir joint.",
            },
            {
                "citizen_idx": 17, "project_idx": 10, "category": "roads",
                "description": "Tar melting and uneven humps near Ajmeri Gate junction.",
                "status": "resolved", "lat": 26.9150, "lng": 75.8180, "days_ago": 35, "resolved_days_ago": 12, "officer_idx": 6,
                "remarks": "Leveling and compacting completed.",
                "ai_severity": "medium", "ai_detected_issue": "Pavement corrugation and bitumen rutting.",
            },
            {
                "citizen_idx": 12, "project_idx": None, "category": "sanitation",
                "description": "Stagnant puddle near public park attracting mosquitoes.",
                "status": "submitted", "lat": 26.9200, "lng": 75.8000, "days_ago": 2, "officer_idx": 7,
                "ai_severity": "low", "ai_detected_issue": "Surface ponding in recreational garden.",
            },
            {
                "citizen_idx": 13, "project_idx": None, "category": "other",
                "description": "Public park bench broken and swings missing chains in Mansarovar.",
                "status": "resolved", "lat": 26.8580, "lng": 75.7650, "days_ago": 45, "resolved_days_ago": 20, "officer_idx": 8,
                "remarks": "New fiberglass benches and child-safe swings installed.",
                "ai_severity": "low", "ai_detected_issue": "Recreational play equipment wear and damage.",
            },
        ]

        sample_tracking_codes = []
        for idx, c_data in enumerate(complaints_data):
            proj = created_projects[c_data["project_idx"]] if c_data["project_idx"] is not None else None
            off = officers[c_data["officer_idx"]]

            c_date = now - datetime.timedelta(days=c_data["days_ago"])
            res_date = now - datetime.timedelta(days=c_data["resolved_days_ago"]) if "resolved_days_ago" in c_data else None

            tid = f"SG-{1001 + idx}"
            sample_tracking_codes.append(tid)

            comp = models.Complaint(
                tracking_id=tid,
                citizen_id=None,
                contact_phone=f"+91 98221 000{idx+10:02d}",
                district_id=off.district_id,
                project_id=proj.id if proj else None,
                category=c_data["category"],
                description=c_data["description"],
                photo_url=None,
                latitude=c_data["lat"],
                longitude=c_data["lng"],
                status=c_data["status"],
                assigned_officer_id=off.id,
                created_at=c_date,
                resolved_at=res_date,
                resolution_remarks=c_data.get("remarks"),
                resolution_photo_url=None,
                ai_severity=c_data.get("ai_severity", "medium"),
                ai_detected_issue=c_data.get("ai_detected_issue"),
                duplicate_count=0,
            )
            db.add(comp)
        db.commit()

        # 5. Run Anomaly Engine
        print("[+] Running Anomaly Engine Rules & Generating AI Explanations...")
        anomaly_engine.run_full_anomaly_scan(db)

        # 6. Seed Initial District Insights
        print("[+] Pre-generating AI District Insights...")
        for d in db.query(models.District).all():
            insight_text = (
                f"Executive AI Briefing for {d.name} District: Active civic health score is calibrated at {d.health_score}/100. "
                f"Currently, {len(d.projects)} key development schemes are in progress. "
                "Surveillance metrics indicate prioritized attention required on active road and stormwater drainage works."
            )
            insight_entry = models.DistrictInsight(
                district_id=d.id,
                summary_text=insight_text,
                period="weekly",
                generated_at=now,
            )
            db.add(insight_entry)
        db.commit()

        # Print Summary
        flag_count = db.query(models.AnomalyFlag).count()
        dist_scores = {d.name: d.health_score for d in db.query(models.District).all()}

        print("\n" + "="*60)
        print("[SUCCESS] SMART GOVERNANCE DB SEEDED (PUBLIC CITIZEN PANEL)!")
        print("="*60)
        print(f"Districts Created: {len(districts)}")
        for dname, score in dist_scores.items():
            print(f"  * {dname}: Health Score = {score}/100")
        print(f"Users Created: 1 Government Admin, {len(officers)} Officers (Citizen Panel is 100% Public)")
        print(f"Projects Created: {len(created_projects)} (with AI Progress Summaries)")
        print(f"Complaints Created: {len(complaints_data)} (with unique SG-XXXX Tracking IDs)")
        print(f"Anomalies Automatically Detected: {flag_count} Flags (with AI Natural-Language Explanations)")
        print(f"District Insights Cached: {len(districts)} AI Briefings")
        print("\nDEMO CREDENTIALS:")
        print("  * Government Admin  : admin@gov.in / admin123")
        print("  * Officer (Pune)    : officer.pune1@gov.in / officer123")
        print("  * Officer (Varanasi): officer.varanasi1@gov.in / officer123")
        print("  * Officer (Jaipur)  : officer.jaipur1@gov.in / officer123")
        print("\nPUBLIC CITIZEN PANEL:")
        print("  * No login required! Accessible directly at /citizen")
        print(f"  * Sample Tracking IDs for testing: {', '.join(sample_tracking_codes[:6])}...")
        print("="*60 + "\n")

    except Exception as e:
        print(f"[ERROR] during seeding: {e}")
        db.rollback()
        raise e
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
