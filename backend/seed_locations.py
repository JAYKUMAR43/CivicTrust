from database import SessionLocal, Base, engine
from models import State, District, Block, Village, Project, Contractor

# Create tables if they don't exist
Base.metadata.create_all(bind=engine)

db = SessionLocal()

# Check if data already exists
if db.query(State).count() > 0:
    print("✓ Database already has location data!")
    db.close()
    exit(0)

print("⏳ Seeding location data...")

# Create States
up = State(name="Uttar Pradesh")
bihar = State(name="Bihar")
mp = State(name="Madhya Pradesh")
db.add_all([up, bihar, mp])
db.commit()
db.refresh(up)
db.refresh(bihar)
db.refresh(mp)

# Create Districts for Uttar Pradesh
lucknow = District(name="Lucknow", state_id=up.id)
kanpur = District(name="Kanpur", state_id=up.id)
varanasi = District(name="Varanasi", state_id=up.id)
db.add_all([lucknow, kanpur, varanasi])
db.commit()
db.refresh(lucknow)
db.refresh(kanpur)
db.refresh(varanasi)

# Create Districts for Bihar
patna = District(name="Patna", state_id=bihar.id)
gaya = District(name="Gaya", state_id=bihar.id)
db.add_all([patna, gaya])
db.commit()
db.refresh(patna)
db.refresh(gaya)

# Create Districts for Madhya Pradesh
bhopal = District(name="Bhopal", state_id=mp.id)
indore = District(name="Indore", state_id=mp.id)
db.add_all([bhopal, indore])
db.commit()
db.refresh(bhopal)
db.refresh(indore)

# Create Blocks for Lucknow
aliganj = Block(name="Aliganj", district_id=lucknow.id)
gomti_nagar = Block(name="Gomti Nagar", district_id=lucknow.id)
db.add_all([aliganj, gomti_nagar])
db.commit()
db.refresh(aliganj)
db.refresh(gomti_nagar)

# Create Blocks for Kanpur
kakadeo = Block(name="Kakadeo", district_id=kanpur.id)
db.add(kakadeo)
db.commit()
db.refresh(kakadeo)

# Create Blocks for Varanasi
arajiline = Block(name="Arajiline", district_id=varanasi.id)
db.add(arajiline)
db.commit()
db.refresh(arajiline)

# Create Blocks for Patna
patna_city = Block(name="Patna City", district_id=patna.id)
db.add(patna_city)
db.commit()
db.refresh(patna_city)

# Create Villages
villages_data = [
    ("Village A", aliganj.id),
    ("Village B", aliganj.id),
    ("Village C", gomti_nagar.id),
    ("Village D", gomti_nagar.id),
    ("Village E", kakadeo.id),
    ("Village F", arajiline.id),
    ("Village G", arajiline.id),
    ("Village H", patna_city.id),
]

for v_name, b_id in villages_data:
    v = Village(name=v_name, block_id=b_id)
    db.add(v)

db.commit()

# Create sample contractors
c1 = Contractor(name="Sharma Constructions", company="Sharma Infra", phone="9876543210", performance=3.5)
c2 = Contractor(name="Yadav Builders", company="Yadav Group", phone="9988776655", performance=4.1)
db.add_all([c1, c2])
db.commit()
db.refresh(c1)
db.refresh(c2)

# Create sample projects
village_a = db.query(Village).filter(Village.name == "Village A").first()
village_f = db.query(Village).filter(Village.name == "Village F").first()

if village_a:
    p1 = Project(
        name="Village A Road Repair",
        description="Repairing 2 km road",
        village_id=village_a.id,
        contractor_id=c1.id,
        budget=500000,
        spent=200000,
        status="ongoing",
        start_year=2025,
        duration_months=6,
        progress_percent=40
    )
    db.add(p1)

if village_f:
    p2 = Project(
        name="Village F Drinking Water Tank",
        description="Overhead tank construction",
        village_id=village_f.id,
        contractor_id=c2.id,
        budget=800000,
        spent=650000,
        status="delayed",
        start_year=2024,
        duration_months=8,
        progress_percent=75
    )
    db.add(p2)

db.commit()
db.close()

print("✔ Database seeded successfully!")
print("  - 3 States")
print("  - 7 Districts")
print("  - 5 Blocks")
print("  - 8 Villages")
print("  - 2 Contractors")
print("  - 2 Sample Projects")
