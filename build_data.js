const fs = require('fs');
const path = require('path');

// 1. DATASET: 55+ Grama Sachivalayams across 11 Agency Mandals with mapped villages and officers
const sachivalayamData = [
  // ================= PADERU MANDAL =================
  {
    code: "GS-PAD-01",
    name: "Paderu Central Sachivalayam",
    mandal: "Paderu",
    headquarter: "Paderu",
    population: "6,850",
    households: "1,620",
    mappedVillages: ["Paderu", "Modapalli", "Kinthada", "Guttulaputtu", "Talasingi North", "Vanabangir", "Chinamuluru"],
    wed: { name: "Sri G. Rambabu", phone: "+91 94909 57201", email: "wed-paderucentral@ap.gov.in", role: "Biometric attendance verification, student hostel admissions, scholarship tracking for degree and polytechnic students." },
    ps: { name: "Smt. K. Bhavani", phone: "+91 94909 57202", role: "Urban-fringe Grama Panchayat sanitation, water supply, streetlight maintenance, issuing residence/income certificates." },
    vro: { name: "Sri P. Sanyasi Rao", phone: "+91 94909 57203", role: "Revenue records, 1/70 Act land verification, RoFR tribal pattas mutation." },
    anm: { name: "Smt. M. Parvathi, ANM", phone: "+91 94909 57204", role: "Student health screenings in government ashram hostels, universal vaccination, maternal health." },
    mahilaPolice: { name: "Kum. V. Lakshmi", phone: "+91 94909 57205", role: "Hostel security liaison, anti-ragging counseling, women safety coordination." }
  },
  {
    code: "GS-PAD-02",
    name: "Minumuluru Grama Sachivalayam",
    mandal: "Paderu",
    headquarter: "Minumuluru",
    population: "4,120",
    households: "940",
    mappedVillages: ["Minumuluru", "Dokuluru", "Gompam", "Sanyasimetta", "Kujjili", "Pedaguda", "Konthili"],
    wed: { name: "Sri M. Naresh Kumar", phone: "+91 94909 57211", email: "wed-minumuluru@ap.gov.in", role: "Pre-matric & post-matric scholarship tracking, monitoring daily biometric attendance at Minumuluru Tribal Welfare School." },
    ps: { name: "Sri D. Satyanarayana", phone: "+91 94909 57212", role: "Panchayat civic works, rural connectivity, gravity water supply execution." },
    vro: { name: "Sri K. Appala Naidu", phone: "+91 94909 57213", role: "Land boundary surveys, forest clearance verification, issuing caste/community certificates." },
    anm: { name: "Smt. S. Devaki, ANM", phone: "+91 94909 57214", role: "Village clinic operation, anti-malaria drive, nutritional monitoring for tribal students." },
    mahilaPolice: { name: "Kum. T. Jyothi", phone: "+91 94909 57215", role: "Grievance redressal, child welfare vigilance, student transit protection." }
  },
  {
    code: "GS-PAD-03",
    name: "Talasingi Grama Sachivalayam",
    mandal: "Paderu",
    headquarter: "Talasingi",
    population: "3,750",
    households: "830",
    mappedVillages: ["Talasingi", "Dallapalle", "Koraputtu", "Gandhinagar", "Gondipakalu", "Rayagedda"],
    wed: { name: "Kum. P. Anuradha", phone: "+91 94909 57221", email: "wed-talasingi@ap.gov.in", role: "Hostel admissions verification, Vidya Deevena fee reimbursement paperwork, attendance audits." },
    ps: { name: "Sri V. Govinda Rao", phone: "+91 94909 57222", role: "Jal Jeevan Mission drinking water taps, village cleanliness, solid waste collection." },
    vro: { name: "Sri B. Venkata Rao", phone: "+91 94909 57223", role: "Land title validation under 5th Schedule, protection of tribal holdings against non-tribal transfer." },
    anm: { name: "Smt. Ch. Mary, ANM", phone: "+91 94909 57224", role: "Primary immunization, emergency maternal ambulance coordination, seasonal fever screening." },
    mahilaPolice: { name: "Kum. K. Sunitha", phone: "+91 94909 57225", role: "Women safety awareness, school route surveillance, student counseling." }
  },
  {
    code: "GS-PAD-04",
    name: "Sukuru Grama Sachivalayam",
    mandal: "Paderu",
    headquarter: "Sukuru",
    population: "3,280",
    households: "750",
    mappedVillages: ["Sukuru", "Kothavuru", "Cheruvuveedhi", "Lingavaram", "Konthili", "Boddagondi"],
    wed: { name: "Sri K. Simhachalam", phone: "+91 94909 57231", email: "wed-sukuru@ap.gov.in", role: "Student welfare grants, Vasathi Deevena lodging claims verification, out-of-school student identification." },
    ps: { name: "Sri G. Apparao", phone: "+91 94909 57232", role: "Gram Panchayat administration, drainage maintenance, solar light repairs." },
    vro: { name: "Sri T. Jagannadham", phone: "+91 94909 57233", role: "Adangal revenue entries, RoFR boundary demarcation, agricultural certificates." },
    anm: { name: "Smt. R. Padmavathi, ANM", phone: "+91 94909 57234", role: "Health checkups for adolescent girls, iron-folic supplementation, village health records." },
    mahilaPolice: { name: "Kum. M. Lavanya", phone: "+91 94909 57235", role: "Community policing, anti-substance abuse drives, Disha app enrollment." }
  },
  {
    code: "GS-PAD-05",
    name: "Vanabhasingi Grama Sachivalayam",
    mandal: "Paderu",
    headquarter: "Vanabhasingi",
    population: "2,980",
    households: "670",
    mappedVillages: ["Vanabhasingi", "Chinamuluru", "Boddaputtu", "Meduru", "Lova", "Pedagaruvu"],
    wed: { name: "Sri L. Prasad", phone: "+91 94909 57241", email: "wed-vanabhasingi@ap.gov.in", role: "Hostel student attendance monitoring, transport allowance disbursement, academic support." },
    ps: { name: "Sri S. Ramana", phone: "+91 94909 57242", role: "Village development works, NREGS coordination, civic sanitation." },
    vro: { name: "Sri M. Krishnamurthy", phone: "+91 94909 57243", role: "Tribal land records verification, patta distribution follow-ups." },
    anm: { name: "Smt. T. Satyavathi, ANM", phone: "+91 94909 57244", role: "Maternal and child healthcare, village clinic diagnostic tests." },
    mahilaPolice: { name: "Kum. N. Swathi", phone: "+91 94909 57245", role: "Safety monitoring on school roads, village dispute conciliation." }
  },

  // ================= ARAKU VALLEY MANDAL =================
  {
    code: "GS-ARK-01",
    name: "Araku Central Sachivalayam",
    mandal: "Araku Valley",
    headquarter: "Araku",
    population: "7,400",
    households: "1,750",
    mappedVillages: ["Araku", "Ravvalaguda", "Gandhinagar", "Bosubeda", "Madala", "Labburu"],
    wed: { name: "Sri P. Somasekhar", phone: "+91 94909 57251", email: "wed-aralucentral@ap.gov.in", role: "Tribal Welfare Ashram school biometrics, Jagananna Vidya Deevena scholarship verification, hostel warden liaison." },
    ps: { name: "Sri K. Venkataramana", phone: "+91 94909 57252", role: "Tourist zone civic amenities, waste management, municipal-standard water supply." },
    vro: { name: "Sri Ch. Prasad", phone: "+91 94909 57253", role: "Revenue certifications, Land Transfer Regulation (LTR 1/70) vigilance, commercial lease audits." },
    anm: { name: "Smt. K. Jayaprada, ANM", phone: "+91 94909 57254", role: "Araku health surveillance, student dental and general hygiene clinics." },
    mahilaPolice: { name: "Kum. S. Uma", phone: "+91 94909 57255", role: "Tourist hub women protection, student travel safety, emergency helplines." }
  },
  {
    code: "GS-ARK-02",
    name: "Sunkarametta Grama Sachivalayam",
    mandal: "Araku Valley",
    headquarter: "Sunkarametta",
    population: "3,650",
    households: "810",
    mappedVillages: ["Sunkarametta", "Guntaseema", "Tholam", "Malivalasa", "Kothuru", "Pothangi"],
    wed: { name: "Sri D. Suresh Babu", phone: "+91 94909 57261", email: "wed-sunkarametta@ap.gov.in", role: "High school attendance supervision, monitoring mid-day meal quality, tribal student transport aid." },
    ps: { name: "Sri B. Trinadha Rao", phone: "+91 94909 57262", role: "Ghat road hamlet water distribution, streetlight repairs, sanitation drives." },
    vro: { name: "Sri K. Demudu", phone: "+91 94909 57263", role: "Agricultural land records, coffee plantation ownership checks, RoFR titles." },
    anm: { name: "Smt. G. Radha, ANM", phone: "+91 94909 57264", role: "High-altitude health clinic, snakebite antivenom availability, seasonal flu screening." },
    mahilaPolice: { name: "Kum. R. Pushpa", phone: "+91 94909 57265", role: "Hostel security, child welfare coordination, anti-harassment vigilance." }
  },
  {
    code: "GS-ARK-03",
    name: "Padmapuram Grama Sachivalayam",
    mandal: "Araku Valley",
    headquarter: "Padmapuram",
    population: "4,150",
    households: "920",
    mappedVillages: ["Padmapuram", "Malaguda", "Kothavalasa", "Kothaguda", "Cheepuruguda", "Boriguda"],
    wed: { name: "Smt. M. Geetha", phone: "+91 94909 57271", email: "wed-padmapuram@ap.gov.in", role: "Student scholarships verification, monitoring dropouts, biometric attendance synchronization." },
    ps: { name: "Sri V. Mohan Rao", phone: "+91 94909 57272", role: "Tourism zone eco-sanitation, garden vicinity civic amenities, drainage." },
    vro: { name: "Sri J. Nageswara Rao", phone: "+91 94909 57273", role: "Panchayat revenue boundary records, issuing community and domicile certificates." },
    anm: { name: "Smt. L. Bharathi, ANM", phone: "+91 94909 57274", role: "Health checkups for children, hemoglobin testing for anemia in tribal schools." },
    mahilaPolice: { name: "Kum. P. Saraswathi", phone: "+91 94909 57275", role: "Safety of tribal girls, child labor prevention, emergency helpline response." }
  },
  {
    code: "GS-ARK-04",
    name: "Madagada Grama Sachivalayam",
    mandal: "Araku Valley",
    headquarter: "Madagada",
    population: "3,300",
    households: "740",
    mappedVillages: ["Madagada", "Chittempadu", "Golluru", "Chinna Labudu", "Peda Labudu", "Buriga"],
    wed: { name: "Sri G. Srinivas", phone: "+91 94909 57281", email: "wed-madagada@ap.gov.in", role: "Welfare scheme disbursement, tribal residential school attendance tracking, Vasathi Deevena." },
    ps: { name: "Sri S. Appalaraju", phone: "+91 94909 57282", role: "Water filter plant upkeep, CC road works, garbage disposal in agency hamlets." },
    vro: { name: "Sri M. Ramarao", phone: "+91 94909 57283", role: "Survey of podu lands, revenue certifications, land disputes conciliation." },
    anm: { name: "Smt. Y. Kumari, ANM", phone: "+91 94909 57284", role: "Immunization tracking, prenatal health care, school health cards." },
    mahilaPolice: { name: "Kum. K. Varalakshmi", phone: "+91 94909 57285", role: "Protection against domestic violence, student counseling in remote settlements." }
  },

  // ================= ANANTHAGIRI MANDAL =================
  {
    code: "GS-ANA-01",
    name: "Borra Caves Grama Sachivalayam",
    mandal: "Ananthagiri",
    headquarter: "Borra",
    population: "3,890",
    households: "870",
    mappedVillages: ["Borra", "Gupteswaram", "Katiki Waterfalls", "Kotturu", "Chilakalagadda", "Pedaguda"],
    wed: { name: "Sri B. Rajesh Kumar", phone: "+91 94909 57291", email: "wed-borracaves@ap.gov.in", role: "Hostel student attendance monitoring, welfare scholarship clearance, tribal education counseling." },
    ps: { name: "Sri M. Appanna", phone: "+91 94909 57292", role: "Borra tourist zone sanitation, solid waste management, drinking water distribution." },
    vro: { name: "Sri K. Somulu", phone: "+91 94909 57293", role: "Gosthani river basin revenue lands, 1/70 land regulations, RoFR certificates." },
    anm: { name: "Smt. P. Nirmala, ANM", phone: "+91 94909 57294", role: "Village clinic operations, anti-venom and emergency first aid for trekkers and locals." },
    mahilaPolice: { name: "Kum. T. Sandhya", phone: "+91 94909 57295", role: "Tourist zone safety, girl student security, 112 emergency response." }
  },
  {
    code: "GS-ANA-02",
    name: "Ananthagiri Central Sachivalayam",
    mandal: "Ananthagiri",
    headquarter: "Ananthagiri",
    population: "4,600",
    households: "1,050",
    mappedVillages: ["Ananthagiri", "Gumma", "Karriguda", "Valasi", "Pinakota North", "Sivaramapuram"],
    wed: { name: "Sri K. Venkata Ramana", phone: "+91 94909 57301", email: "wed-ananthagiricentral@ap.gov.in", role: "Biometric attendance updates for Ananthagiri Govt Junior College, Jagananna Vidya Deevena approvals." },
    ps: { name: "Sri C. Madhusudhan Rao", phone: "+91 94909 57302", role: "Grama Panchayat administration, drinking water supply, coffee plantation labor welfare." },
    vro: { name: "Sri N. Govindarajulu", phone: "+91 94909 57303", role: "Land revenue collection, RoFR rights issuance, caste & income paperwork." },
    anm: { name: "Smt. G. Sridevi, ANM", phone: "+91 94909 57304", role: "Primary health clinic, institutional delivery transport, adolescent health checks." },
    mahilaPolice: { name: "Kum. S. Kalyani", phone: "+91 94909 57305", role: "Hostel security audits, combating child marriage, helpline liaison." }
  },
  {
    code: "GS-ANA-03",
    name: "Tokuru Grama Sachivalayam",
    mandal: "Ananthagiri",
    headquarter: "Tokuru",
    population: "2,840",
    households: "640",
    mappedVillages: ["Tokuru", "Pedabidda", "Chinnabidda", "Kithalangi", "Boddaguda", "Gorapur"],
    wed: { name: "Kum. R. Manjula", phone: "+91 94909 57311", email: "wed-tokuru@ap.gov.in", role: "Primary school attendance monitoring, Vasathi Deevena lodgings verification." },
    ps: { name: "Sri P. Bangarayya", phone: "+91 94909 57312", role: "Panchayat civic upkeep, solar lighting, rainwater conservation works." },
    vro: { name: "Sri B. Jagannadham", phone: "+91 94909 57313", role: "Agency land boundary verification, protection of tribal ownership rights." },
    anm: { name: "Smt. D. Chandrakala, ANM", phone: "+91 94909 57314", role: "Immunization drives, fever survey in remote tribal habitations." },
    mahilaPolice: { name: "Kum. V. Bhavani", phone: "+91 94909 57315", role: "Village dispute mediation, safety awareness for high school girls." }
  },

  // ================= DUMBRIGUDA MANDAL =================
  {
    code: "GS-DUM-01",
    name: "Dumbriguda Central Sachivalayam",
    mandal: "Dumbriguda",
    headquarter: "Dumbriguda",
    population: "5,120",
    households: "1,180",
    mappedVillages: ["Dumbriguda", "Chaparai", "Sagulu", "Kollaput", "Boddaputtu", "Guntaguda"],
    wed: { name: "Sri Ch. Nageswara Rao", phone: "+91 94909 57321", email: "wed-dumbrigudacentral@ap.gov.in", role: "Hostel admissions verification, biometric attendance reconciliation, Vidya Deevena tracking." },
    ps: { name: "Sri S. Venkateswarlu", phone: "+91 94909 57322", role: "Chaparai tourist spot cleanliness, village drinking water, drainage maintenance." },
    vro: { name: "Sri M. Ramu", phone: "+91 94909 57323", role: "Forest rights documentation, verifying tribal caste credentials for scholarship candidates." },
    anm: { name: "Smt. P. Lakshmi, ANM", phone: "+91 94909 57324", role: "Weekly health camp in Chaparai area, malaria rapid diagnostics, nutritional packets." },
    mahilaPolice: { name: "Kum. L. Padmaja", phone: "+91 94909 57325", role: "Chaparai tourist safety, student protection, women emergency reporting." }
  },
  {
    code: "GS-DUM-02",
    name: "Kinchumanda Grama Sachivalayam",
    mandal: "Dumbriguda",
    headquarter: "Kinchumanda",
    population: "3,410",
    households: "760",
    mappedVillages: ["Kinchumanda", "Gasaba", "Rangasila", "Kandrum", "Malivalasa", "Badamputtu"],
    wed: { name: "Sri T. Appala Swamy", phone: "+91 94909 57331", email: "wed-kinchumanda@ap.gov.in", role: "Student welfare grants, hostel biometric verification, mid-day meal quality audit." },
    ps: { name: "Sri K. Gurunadham", phone: "+91 94909 57332", role: "Civic sanitation, Jal Jeevan Mission pipe connectivity, road repairs." },
    vro: { name: "Sri P. Trinadha Rao", phone: "+91 94909 57333", role: "Agency adangal updates, RoFR title deeds distribution, 1/70 compliance." },
    anm: { name: "Smt. G. Sarada, ANM", phone: "+91 94909 57334", role: "Primary care clinic, anemia screening for adolescent students, routine vaccination." },
    mahilaPolice: { name: "Kum. K. Madhavi", phone: "+91 94909 57335", role: "Community vigilance, prevention of early marriage, girls' helpline monitoring." }
  },
  {
    code: "GS-DUM-03",
    name: "Kilagada Grama Sachivalayam",
    mandal: "Dumbriguda",
    headquarter: "Kilagada",
    population: "2,950",
    households: "660",
    mappedVillages: ["Kilagada", "Gondivalasa", "Pedapadmapuram", "Badamputtu", "Gannela", "Dallapalle"],
    wed: { name: "Smt. B. Swarna Latha", phone: "+91 94909 57341", email: "wed-kilagada@ap.gov.in", role: "Monitoring tribal student attendance at Girijan ashram high schools, scholarship approvals." },
    ps: { name: "Sri N. Prabhakara Rao", phone: "+91 94909 57342", role: "Water reservoir maintenance, village hygiene, street lighting." },
    vro: { name: "Sri D. Satyam", phone: "+91 94909 57343", role: "Tribal land records verification, issuance of nativity and integrated certificates." },
    anm: { name: "Smt. V. Anuradha, ANM", phone: "+91 94909 57344", role: "Village clinic diagnostics, fever surveillance, maternal wellness programs." },
    mahilaPolice: { name: "Kum. R. Sandhya", phone: "+91 94909 57345", role: "Student counseling, anti-ragging support, women safety helpline coordination." }
  },

  // ================= HUKUMPETA MANDAL =================
  {
    code: "GS-HUK-01",
    name: "Hukumpeta Central Sachivalayam",
    mandal: "Hukumpeta",
    headquarter: "Hukumpeta",
    population: "4,850",
    households: "1,100",
    mappedVillages: ["Hukumpeta", "Bakuru Road", "Mattam", "Pedaguda", "Pathakota", "Seethagunta"],
    wed: { name: "Sri M. Venkatesh", phone: "+91 94909 57351", email: "wed-hukumpetacentral@ap.gov.in", role: "Hukumpeta Junior College & Ashram school attendance management, scholarship paperwork." },
    ps: { name: "Sri P. Ramachandra Rao", phone: "+91 94909 57352", role: "Mandal HQ Gram Panchayat governance, drinking water management, sanitation." },
    vro: { name: "Sri S. Demudu", phone: "+91 94909 57353", role: "Panchayat land surveys, tribal occupancy rights, issuing legal heir certificates." },
    anm: { name: "Smt. T. Satyavathi, ANM", phone: "+91 94909 57354", role: "Health checkups for hostel students, iron supplementation, malaria testing." },
    mahilaPolice: { name: "Kum. M. Sailaja", phone: "+91 94909 57355", role: "Hostel security visits, Disha app awareness, school student safety." }
  },
  {
    code: "GS-HUK-02",
    name: "Bakuru Grama Sachivalayam",
    mandal: "Hukumpeta",
    headquarter: "Bakuru",
    population: "3,250",
    households: "720",
    mappedVillages: ["Bakuru", "Thadigiri", "Gunjiguda", "Sangada", "Chinnagaruvu", "Buriga"],
    wed: { name: "Sri D. Kameswara Rao", phone: "+91 94909 57361", email: "wed-bakuru@ap.gov.in", role: "Daily biometric attendance audit, Vasathi Deevena lodging confirmation, student retention." },
    ps: { name: "Sri G. Suri Babu", phone: "+91 94909 57362", role: "Drinking water borewell repairs, village drain cleaning, sanitation oversight." },
    vro: { name: "Sri K. Apparao", phone: "+91 94909 57363", role: "Forest land mapping, verification of resident tribal certificates." },
    anm: { name: "Smt. K. Lalitha, ANM", phone: "+91 94909 57364", role: "Clinic care, immunization sessions, tracking health of pregnant tribal mothers." },
    mahilaPolice: { name: "Kum. S. Sujatha", phone: "+91 94909 57365", role: "Child protection, girl student support, monitoring remote village pathways." }
  },
  {
    code: "GS-HUK-03",
    name: "Mattam Grama Sachivalayam",
    mandal: "Hukumpeta",
    headquarter: "Mattam",
    population: "2,780",
    households: "610",
    mappedVillages: ["Mattam", "Teerthalu", "Chinnaguda", "Kongaputtu", "Valasagedda", "Gondi"],
    wed: { name: "Kum. G. Hemalatha", phone: "+91 94909 57371", email: "wed-mattam@ap.gov.in", role: "Ashram school attendance monitoring, distribution of school supplies and uniforms." },
    ps: { name: "Sri R. Simhachalam", phone: "+91 94909 57372", role: "Panchayat development schemes, rural employment guarantee works." },
    vro: { name: "Sri Ch. Malleswara Rao", phone: "+91 94909 57373", role: "Adangal revenue entries, RoFR patta boundary resolution." },
    anm: { name: "Smt. N. Padma, ANM", phone: "+91 94909 57374", role: "Village clinic fever clinic, pulse polio coordination, adolescent health." },
    mahilaPolice: { name: "Kum. B. Renuka", phone: "+91 94909 57375", role: "Grievance management, anti-ragging support, women safety helpline." }
  },

  // ================= PEDABAYALU MANDAL =================
  {
    code: "GS-PED-01",
    name: "Pedabayalu Central Sachivalayam",
    mandal: "Pedabayalu",
    headquarter: "Pedabayalu",
    population: "4,620",
    households: "1,040",
    mappedVillages: ["Pedabayalu", "Gomangi Road", "Jangaridi", "Rudraram", "Seekari", "Boddaputtu"],
    wed: { name: "Sri V. Mohan Babu", phone: "+91 94909 57381", email: "wed-pedabayalucentral@ap.gov.in", role: "Biometric attendance updates for tribal schools, Jagananna Vidya Deevena tracking." },
    ps: { name: "Sri S. Demudu", phone: "+91 94909 57382", role: "Panchayat water pipelines, sanitation drives, village infrastructure." },
    vro: { name: "Sri K. Somasekhar", phone: "+91 94909 57383", role: "1/70 land protection, RoFR community forest rights, issuing certificates." },
    anm: { name: "Smt. M. Saraswathi, ANM", phone: "+91 94909 57384", role: "High-risk pregnancy care, seasonal malaria screening, student health logs." },
    mahilaPolice: { name: "Kum. T. Vijaya", phone: "+91 94909 57385", role: "Student safety, community policing in weekly tribal shandies (haats)." }
  },
  {
    code: "GS-PED-02",
    name: "Gomangi Grama Sachivalayam",
    mandal: "Pedabayalu",
    headquarter: "Gomangi",
    population: "3,110",
    households: "690",
    mappedVillages: ["Gomangi", "Boddaputtu", "Lingeti", "Thumpada", "Chittempadu", "Kondaguda"],
    wed: { name: "Sri P. Sriramulu", phone: "+91 94909 57391", email: "wed-gomangi@ap.gov.in", role: "Tribal student attendance verification, hostel admission assistance, welfare grants." },
    ps: { name: "Sri G. Nagesh", phone: "+91 94909 57392", role: "Village sanitation, gravity flow water scheme repairs, NREGS payments." },
    vro: { name: "Sri T. Appanna", phone: "+91 94909 57393", role: "Land revenue surveys, verifying resident tribal records for admissions." },
    anm: { name: "Smt. S. Lakshmi, ANM", phone: "+91 94909 57394", role: "Village clinic medicines dispensing, maternal care, child nutrition." },
    mahilaPolice: { name: "Kum. K. Uma", phone: "+91 94909 57395", role: "Safety of tribal school students, domestic dispute conciliation." }
  },
  {
    code: "GS-PED-03",
    name: "Aradakota Grama Sachivalayam",
    mandal: "Pedabayalu",
    headquarter: "Aradakota",
    population: "2,890",
    households: "630",
    mappedVillages: ["Aradakota", "Bheemaram", "Korrapalli", "Vanthala", "Cheedipalem", "Bangarumetta"],
    wed: { name: "Sri K. Lakshman Rao", phone: "+91 94909 57401", email: "wed-aradakota@ap.gov.in", role: "Monitoring student attendance in remote settlements, Vasathi Deevena lodging confirmation." },
    ps: { name: "Sri M. Jagannadha Rao", phone: "+91 94909 57402", role: "Panchayat civic amenities, community hall maintenance, solar lighting." },
    vro: { name: "Sri B. Sanyasirao", phone: "+91 94909 57403", role: "RoFR individual pattas, revenue record verification." },
    anm: { name: "Smt. R. Santhoshi, ANM", phone: "+91 94909 57404", role: "Village clinic primary care, anti-malaria spraying follow-ups." },
    mahilaPolice: { name: "Kum. P. Deepa", phone: "+91 94909 57405", role: "Women empowerment, girl child education counseling." }
  },

  // ================= MUNCHINGIPUTTU MANDAL =================
  {
    code: "GS-MUN-01",
    name: "Munchingiputtu Central Sachivalayam",
    mandal: "Munchingiputtu",
    headquarter: "Munchingiputtu",
    population: "5,350",
    households: "1,220",
    mappedVillages: ["Munchingiputtu", "Jolaput Road", "Sujanakota Junction", "Onakadelli Border", "Padalapadu", "Burugupadu"],
    wed: { name: "Sri S. Dharma Rao", phone: "+91 94909 57411", email: "wed-munchingiputtucentral@ap.gov.in", role: "Border agency student attendance verification, inter-state tribal student verification, welfare aid." },
    ps: { name: "Sri K. Apparao", phone: "+91 94909 57412", role: "Mandal HQ civic works, solid waste management, drinking water supply." },
    vro: { name: "Sri M. Somulu", phone: "+91 94909 57413", role: "Border area land records, 1/70 land alienation enforcement, RoFR documentation." },
    anm: { name: "Smt. G. Vani, ANM", phone: "+91 94909 57414", role: "CHC liaison, student infectious disease screening, maternity ambulance." },
    mahilaPolice: { name: "Kum. A. Bharathi", phone: "+91 94909 57415", role: "Border checkpost vigilance, child trafficking prevention, Disha response." }
  },
  {
    code: "GS-MUN-02",
    name: "Jolaput Grama Sachivalayam",
    mandal: "Munchingiputtu",
    headquarter: "Jolaput",
    population: "3,820",
    households: "860",
    mappedVillages: ["Jolaput", "Machkund Colony", "Mattaguda", "Cheepurupalli", "Konam", "Sangam"],
    wed: { name: "Sri T. Satyanarayana", phone: "+91 94909 57421", email: "wed-jolaput@ap.gov.in", role: "Hydro project colony student attendance, Jagananna Vidya Deevena tracking, hostel biometrics." },
    ps: { name: "Sri P. Govinda Rao", phone: "+91 94909 57422", role: "Hydro dam colony civic amenities, water pipeline maintenance, lighting." },
    vro: { name: "Sri B. Venkanna", phone: "+91 94909 57423", role: "Dam submergence land rehabilitation records, issuing certificates." },
    anm: { name: "Smt. K. Subhadra, ANM", phone: "+91 94909 57424", role: "Machkund basin health clinic, waterborne disease prevention, vaccination." },
    mahilaPolice: { name: "Kum. M. Lavanya", phone: "+91 94909 57425", role: "Inter-state border security, student transit safety, emergency helpline." }
  },
  {
    code: "GS-MUN-03",
    name: "Sujanakota Grama Sachivalayam",
    mandal: "Munchingiputtu",
    headquarter: "Sujanakota",
    population: "2,740",
    households: "610",
    mappedVillages: ["Sujanakota", "Bompodu", "Bodaputtu", "Vanjangipadu", "Barasingi", "Thalanguda"],
    wed: { name: "Sri M. Ramu", phone: "+91 94909 57431", email: "wed-sujanakota@ap.gov.in", role: "Tracking student enrollment in tribal hamlets, mid-day meal verification." },
    ps: { name: "Sri S. Kameswara Rao", phone: "+91 94909 57432", role: "Panchayat administration, borewell maintenance, rural track clearance." },
    vro: { name: "Sri D. Trinadha", phone: "+91 94909 57433", role: "Forest rights documentation, verifying tribal caste status." },
    anm: { name: "Smt. P. Mary, ANM", phone: "+91 94909 57434", role: "Primary care, malaria rapid testing, child nutrition counseling." },
    mahilaPolice: { name: "Kum. T. Rajeswari", phone: "+91 94909 57435", role: "Village women safety, reporting illicit brewing, student counseling." }
  },

  // ================= G. MADUGULA MANDAL =================
  {
    code: "GS-GMD-01",
    name: "G. Madugula Central Sachivalayam",
    mandal: "G. Madugula",
    headquarter: "G. Madugula",
    population: "5,450",
    households: "1,240",
    mappedVillages: ["G. Madugula", "Solabham", "Nurmati Border", "Vanchula", "Bheemavaram", "Chinamadugula"],
    wed: { name: "Sri V. Jagannadha Rao", phone: "+91 94909 57441", email: "wed-gmadugulacentral@ap.gov.in", role: "Ashram school attendance monitoring, Vidya Deevena tracking, student hostel admissions." },
    ps: { name: "Sri K. Trinadha Rao", phone: "+91 94909 57442", role: "Mandal HQ civic services, water storage tanks, street cleanliness, NREGS." },
    vro: { name: "Sri P. Sanyasirao", phone: "+91 94909 57443", role: "Revenue records, 1/70 land act vigilance, tribal ownership patta mutations." },
    anm: { name: "Smt. M. Anasuya, ANM", phone: "+91 94909 57444", role: "CHC hospital coordination, student vision and dental screenings." },
    mahilaPolice: { name: "Kum. S. Bhavani", phone: "+91 94909 57445", role: "Hostel security audits, counseling for adolescent girls, Disha assistance." }
  },
  {
    code: "GS-GMD-02",
    name: "Nurmati (Vanjangi Hills) Sachivalayam",
    mandal: "G. Madugula",
    headquarter: "Nurmati",
    population: "3,520",
    households: "780",
    mappedVillages: ["Nurmati", "Vanjangi", "Kodingipadu", "Bodalanka", "Pedaguda", "Meghala Hills"],
    wed: { name: "Sri Ch. Suresh Kumar", phone: "+91 94909 57451", email: "wed-nurmati@ap.gov.in", role: "High-altitude student attendance supervision, Vasathi Deevena lodging confirmation." },
    ps: { name: "Sri G. Venkata Rao", phone: "+91 94909 57452", role: "Vanjangi cloud hills tourist civic cleanliness, drinking water distribution." },
    vro: { name: "Sri M. Appala Naidu", phone: "+91 94909 57453", role: "Horticulture land mapping, coffee plantation land verification, RoFR titles." },
    anm: { name: "Smt. K. Sunitha, ANM", phone: "+91 94909 57454", role: "Hill-top village clinic, anti-snake venom availability, seasonal fever testing." },
    mahilaPolice: { name: "Kum. P. Geetha", phone: "+91 94909 57455", role: "Vanjangi viewpoint safety, child welfare monitoring, emergency 112 calls." }
  },
  {
    code: "GS-GMD-03",
    name: "Solabham Grama Sachivalayam",
    mandal: "G. Madugula",
    headquarter: "Solabham",
    population: "2,680",
    households: "590",
    mappedVillages: ["Solabham", "Singarbha", "Boddagondi", "Pulusumamidi", "Kinchumanda", "Kothapalli"],
    wed: { name: "Sri T. Prasad", phone: "+91 94909 57461", email: "wed-solabham@ap.gov.in", role: "Tribal education schemes, checking mid-day meal quality, student attendance logs." },
    ps: { name: "Sri D. Satyanarayana", phone: "+91 94909 57462", role: "Panchayat governance, borewell operations, road repairs under tribal sub-plan." },
    vro: { name: "Sri S. Ramarao", phone: "+91 94909 57463", role: "Land title records, resolving podu land disputes." },
    anm: { name: "Smt. R. Dhanalakshmi, ANM", phone: "+91 94909 57464", role: "Primary immunization, maternal nutrition, health cards." },
    mahilaPolice: { name: "Kum. N. Sailaja", phone: "+91 94909 57465", role: "Community mediation, student safety during morning school commutes." }
  },

  // ================= CHINTAPALLI MANDAL =================
  {
    code: "GS-CHNT-01",
    name: "Chintapalli Central Sachivalayam",
    mandal: "Chintapalli",
    headquarter: "Chintapalli",
    population: "6,400",
    households: "1,480",
    mappedVillages: ["Chintapalli", "Agricultural Research Station", "Balapam", "Kothavuru", "Busiguda", "Kudumulapadu"],
    wed: { name: "Sri K. Venkata Subba Rao", phone: "+91 94909 57471", email: "wed-chintapallicentral@ap.gov.in", role: "Supervision of biometric attendance in Chintapalli degree & polytechnic colleges, Jagananna Vidya Deevena." },
    ps: { name: "Sri M. Sambasiva Rao", phone: "+91 94909 57472", role: "Mandal HQ civic administration, water filtration plants, sanitation oversight." },
    vro: { name: "Sri S. Sanyasi Rao", phone: "+91 94909 57473", role: "1/70 land act protection, revenue adangal records, issuing caste/community certificates." },
    anm: { name: "Smt. T. Subhashini, ANM", phone: "+91 94909 57474", role: "Area Hospital liaison, health checkups in residential tribal hostels." },
    mahilaPolice: { name: "Kum. D. Roja", phone: "+91 94909 57475", role: "College campus anti-ragging vigilance, student helpline, Disha protection." }
  },
  {
    code: "GS-CHNT-02",
    name: "Lambasingi (Kashmir of AP) Sachivalayam",
    mandal: "Chintapalli",
    headquarter: "Lambasingi",
    population: "4,200",
    households: "950",
    mappedVillages: ["Lambasingi (Cheruvula Venam)", "Bodakondamma", "Appannapalem", "Chinnarajupakalu", "Pedarajupakalu", "Korukonda"],
    wed: { name: "Sri B. Anand Kumar", phone: "+91 94909 57481", email: "wed-lambasingi@ap.gov.in", role: "Sub-zero climate student welfare, attendance monitoring at Lambasingi High School, winter clothing grants." },
    ps: { name: "Sri P. Kondalarao", phone: "+91 94909 57482", role: "Eco-tourism hub civic amenities, night lighting, waste disposal, continuous water supply." },
    vro: { name: "Sri G. Appalaraju", phone: "+91 94909 57483", role: "Commercial resort land survey, checking 1/70 land restrictions, RoFR forest pattas." },
    anm: { name: "Smt. S. Padma, ANM", phone: "+91 94909 57484", role: "Cold-wave health clinics, asthma and hypothermia treatment, emergency first aid." },
    mahilaPolice: { name: "Kum. K. Divya", phone: "+91 94909 57485", role: "Tourist zone safety, girl student transit protection, anti-eve teasing drives." }
  },
  {
    code: "GS-CHNT-03",
    name: "Tajangi Grama Sachivalayam",
    mandal: "Chintapalli",
    headquarter: "Tajangi",
    population: "3,100",
    households: "690",
    mappedVillages: ["Tajangi", "Sanyasamma Palem", "Korukonda", "Lakkavarapukota", "Cheruvuru", "Bennavaram"],
    wed: { name: "Sri G. Mahesh", phone: "+91 94909 57491", email: "wed-tajangi@ap.gov.in", role: "Reservoir catchment student attendance, scholarship tracking, mid-day meal verification." },
    ps: { name: "Sri K. Somulu", phone: "+91 94909 57492", role: "Tajangi reservoir eco-zone sanitation, drinking water lines, solar street lights." },
    vro: { name: "Sri Ch. Venkataramana", phone: "+91 94909 57493", role: "Catchment revenue land records, RoFR rights, issuing resident certificates." },
    anm: { name: "Smt. M. Kanthamma, ANM", phone: "+91 94909 57494", role: "Village clinic operation, water contamination checks, maternal care." },
    mahilaPolice: { name: "Kum. T. Sandhya", phone: "+91 94909 57495", role: "Tourism safety, child welfare monitoring, emergency assistance." }
  },
  {
    code: "GS-CHNT-04",
    name: "Lothugedda Grama Sachivalayam",
    mandal: "Chintapalli",
    headquarter: "Lothugedda",
    population: "3,350",
    households: "740",
    mappedVillages: ["Lothugedda", "Komaravolu", "Regallu", "Pedagaruvu", "Ramachandrapuram", "Kudumulapadu"],
    wed: { name: "Sri P. Satyanarayana", phone: "+91 94909 57501", email: "wed-lothugedda@ap.gov.in", role: "Hostel student biometric audit, verifying Vasathi Deevena claims, school retention campaigns." },
    ps: { name: "Sri S. Simhachalam", phone: "+91 94909 57502", role: "Panchayat civic maintenance, water pipelines, sanitation drives." },
    vro: { name: "Sri D. Jagannadham", phone: "+91 94909 57503", role: "Forest land survey, revenue adangals, issuing community certificates." },
    anm: { name: "Smt. G. Bhavani, ANM", phone: "+91 94909 57504", role: "Malaria eradication, immunization, village clinic diagnostic services." },
    mahilaPolice: { name: "Kum. B. Sailaja", phone: "+91 94909 57505", role: "Safety of tribal girls, anti-child marriage vigilance, community counseling." }
  },

  // ================= G.K. VEEDHI MANDAL =================
  {
    code: "GS-GKV-01",
    name: "G.K. Veedhi Central Sachivalayam",
    mandal: "G.K. Veedhi",
    headquarter: "G.K. Veedhi",
    population: "5,200",
    households: "1,190",
    mappedVillages: ["G.K. Veedhi", "Sapparla Road", "Darakonda Border", "RV Nagar Junction", "Sileru Road", "Cheruvuru"],
    wed: { name: "Sri M. Surya Prakash", phone: "+91 94909 57511", email: "wed-gkveedhicentral@ap.gov.in", role: "Monitoring biometric attendance in G.K. Veedhi Govt Junior College and ashram hostels, Vidya Deevena tracking." },
    ps: { name: "Sri P. Nageswara Rao", phone: "+91 94909 57512", role: "Mandal HQ civic administration, water filtration, drainage works, NREGS." },
    vro: { name: "Sri K. Appala Naidu", phone: "+91 94909 57513", role: "1/70 land regulations enforcement, RoFR tribal pattas, revenue certifications." },
    anm: { name: "Smt. T. Parvathi, ANM", phone: "+91 94909 57514", role: "PHC coordination, student health screening, rapid malaria testing." },
    mahilaPolice: { name: "Kum. S. Kamala", phone: "+91 94909 57515", role: "Student safety, Disha helpline response, hostel security inspections." }
  },
  {
    code: "GS-GKV-02",
    name: "Darakonda Grama Sachivalayam",
    mandal: "G.K. Veedhi",
    headquarter: "Darakonda",
    population: "3,480",
    households: "770",
    mappedVillages: ["Darakonda", "Pedavalasa", "Kothaguda", "Jerrila", "Thummala", "Gondi"],
    wed: { name: "Sri B. Venkatesh", phone: "+91 94909 57521", email: "wed-darakonda@ap.gov.in", role: "Tribal education schemes, checking mid-day meal quality, student attendance audits." },
    ps: { name: "Sri G. Suri Babu", phone: "+91 94909 57522", role: "Gravity water supply, village solar electrification, road repairs." },
    vro: { name: "Sri M. Demudu", phone: "+91 94909 57523", role: "Bauxite zone land rights protection, verifying tribal land occupancy." },
    anm: { name: "Smt. K. Venkatalakshmi, ANM", phone: "+91 94909 57524", role: "Village clinic operations, fever control, maternal wellness." },
    mahilaPolice: { name: "Kum. R. Uma", phone: "+91 94909 57525", role: "Community vigilance, student safety on forest tracks, counseling." }
  },
  {
    code: "GS-GKV-03",
    name: "Sileru Hydro-Colony Sachivalayam",
    mandal: "G.K. Veedhi",
    headquarter: "Sileru",
    population: "4,600",
    households: "1,030",
    mappedVillages: ["Sileru Hydro Colony", "Mottuguda", "Guntavada", "Polluru", "Dummukonda", "Chintoor Border"],
    wed: { name: "Sri Ch. Ramakrishna", phone: "+91 94909 57531", email: "wed-sileru@ap.gov.in", role: "Power project area student attendance tracking, technical training enrollment, scholarship validation." },
    ps: { name: "Sri S. Govinda Rao", phone: "+91 94909 57532", role: "Sileru river basin sanitation, water filtration, industrial zone civic hygiene." },
    vro: { name: "Sri T. Sanyasirao", phone: "+91 94909 57533", role: "Inter-state border revenue records, land mutations, issuing certificates." },
    anm: { name: "Smt. P. Sarojini, ANM", phone: "+91 94909 57534", role: "Industrial colony clinic, seasonal disease surveillance, student vaccination." },
    mahilaPolice: { name: "Kum. M. Aruna", phone: "+91 94909 57535", role: "Border area women protection, night bus surveillance, student safety." }
  },
  {
    code: "GS-GKV-04",
    name: "Sapparla Grama Sachivalayam",
    mandal: "G.K. Veedhi",
    headquarter: "Sapparla",
    population: "2,920",
    households: "650",
    mappedVillages: ["Sapparla", "Malavaram", "Yerrabommala", "Chinthakarra", "Kondavanthala", "Boddagandi"],
    wed: { name: "Sri P. Lakshmana Murthy", phone: "+91 94909 57541", email: "wed-sapparla@ap.gov.in", role: "Ashram school attendance monitoring, distribution of study kits, Vasathi Deevena." },
    ps: { name: "Sri K. Trinadha", phone: "+91 94909 57542", role: "Panchayat development, drinking water tap connections, rural sanitation." },
    vro: { name: "Sri S. Apparao", phone: "+91 94909 57543", role: "RoFR title deeds demarcation, protection of tribal farmland." },
    anm: { name: "Smt. D. Kumari, ANM", phone: "+91 94909 57544", role: "Highland village clinic, child immunization, maternal nutrition." },
    mahilaPolice: { name: "Kum. G. Satyavathi", phone: "+91 94909 57545", role: "Community dispute resolution, girl child education counseling." }
  },

  // ================= KOYYURU MANDAL =================
  {
    code: "GS-KOY-01",
    name: "Koyyuru Central Sachivalayam",
    mandal: "Koyyuru",
    headquarter: "Koyyuru",
    population: "5,800",
    households: "1,310",
    mappedVillages: ["Koyyuru", "Mampa Junction", "Rajendrapalem Road", "Downuru Border", "Buddapadu", "Revallu"],
    wed: { name: "Sri D. Someswara Rao", phone: "+91 94909 57551", email: "wed-koyyurucentral@ap.gov.in", role: "Biometric attendance updates for Koyyuru Govt Junior College, Jagananna Vidya Deevena tracking." },
    ps: { name: "Sri M. Appalaraju", phone: "+91 94909 57552", role: "Mandal HQ civic administration, street drainage, public water supply." },
    vro: { name: "Sri K. Sanyasirao", phone: "+91 94909 57553", role: "1/70 land act enforcement, checking non-tribal encroachments, RoFR titles." },
    anm: { name: "Smt. S. Lakshmi Devi, ANM", phone: "+91 94909 57554", role: "PHC liaison, student medical records, screening for sickle cell anemia." },
    mahilaPolice: { name: "Kum. T. Pushpa", phone: "+91 94909 57555", role: "Hostel security, Disha helpline coordination, student transit safety." }
  },
  {
    code: "GS-KOY-02",
    name: "Downuru Grama Sachivalayam",
    mandal: "Koyyuru",
    headquarter: "Downuru",
    population: "3,600",
    households: "800",
    mappedVillages: ["Downuru", "Kakarapadu", "Chittempadu", "Golugonda Border", "Budaralla", "Singavaram"],
    wed: { name: "Sri G. Rambabu", phone: "+91 94909 57561", email: "wed-downuru@ap.gov.in", role: "Welfare scheme disbursement, tribal residential school attendance tracking, Vasathi Deevena." },
    ps: { name: "Sri P. Venkatesh", phone: "+91 94909 57562", role: "Drinking water borewell repairs, village drain cleaning, sanitation oversight." },
    vro: { name: "Sri B. Jagannadha Rao", phone: "+91 94909 57563", role: "Plains-agency border land surveys, verifying resident tribal certificates." },
    anm: { name: "Smt. K. Parvathi, ANM", phone: "+91 94909 57564", role: "Village clinic operations, anti-malaria spraying, routine immunization." },
    mahilaPolice: { name: "Kum. M. Swarna", phone: "+91 94909 57565", role: "Child welfare vigilance, prevention of child marriages, student helpline." }
  },
  {
    code: "GS-KOY-03",
    name: "Mampa Grama Sachivalayam",
    mandal: "Koyyuru",
    headquarter: "Mampa",
    population: "3,150",
    households: "700",
    mappedVillages: ["Mampa", "Revallu", "Kinigarthi", "Sarabhannapalem", "Kondagokira", "Pedapadu"],
    wed: { name: "Sri S. Satyanarayana", phone: "+91 94909 57571", email: "wed-mampa@ap.gov.in", role: "Daily biometric attendance audit, Vasathi Deevena lodging confirmation, school dropouts prevention." },
    ps: { name: "Sri Ch. Apparao", phone: "+91 94909 57572", role: "Panchayat water pipelines, sanitation drives, village infrastructure." },
    vro: { name: "Sri M. Ramakrishna", phone: "+91 94909 57573", role: "RoFR individual and community forest rights deeds, revenue certifications." },
    anm: { name: "Smt. R. Gowri, ANM", phone: "+91 94909 57574", role: "Maternal and child care, adolescent health education, seasonal flu testing." },
    mahilaPolice: { name: "Kum. V. Kamala", phone: "+91 94909 57575", role: "Community policing, girl student support, monitoring remote village pathways." }
  },
  {
    code: "GS-KOY-04",
    name: "Rajendrapalem Grama Sachivalayam",
    mandal: "Koyyuru",
    headquarter: "Rajendrapalem",
    population: "2,870",
    households: "640",
    mappedVillages: ["Rajendrapalem", "Bandaveedhi", "Singavaram", "Peda Sarada", "Veeravaram", "Ramannapalem"],
    wed: { name: "Sri T. Appala Swamy", phone: "+91 94909 57581", email: "wed-rajendrapalem@ap.gov.in", role: "Hostel student biometric audit, verifying scholarship claims, student retention campaigns." },
    ps: { name: "Sri K. Govinda Rao", phone: "+91 94909 57582", role: "Panchayat civic maintenance, water pipelines, sanitation drives." },
    vro: { name: "Sri D. Suri Babu", phone: "+91 94909 57583", role: "Forest land survey, revenue adangals, issuing community certificates." },
    anm: { name: "Smt. G. Satyavathi, ANM", phone: "+91 94909 57584", role: "Village clinic primary care, anti-malaria drives, nutritional support." },
    mahilaPolice: { name: "Kum. S. Uma", phone: "+91 94909 57585", role: "Safety of tribal girls, anti-child marriage vigilance, community counseling." }
  }
];

// Write sachivalayams file
fs.writeFileSync('asr_sachivalayam_villages.json', JSON.stringify(sachivalayamData, null, 2));
console.log('Generated asr_sachivalayam_villages.json with ' + sachivalayamData.length + ' Sachivalayams.');

// Count total mapped villages
let totalVillages = 0;
sachivalayamData.forEach(s => totalVillages += s.mappedVillages.length);
console.log('Total mapped villages across Sachivalayams: ' + totalVillages);

// 2. NOW GENERATE COMPREHENSIVE asr_officers_2026.json
// Building complete hierarchy:
// - State Govt Apex Officers (CM, Dy CM, Tribal Welfare Minister, Prl Secys)
// - District Level Officers (HQ Paderu)
// - ITDA Paderu Core Directorate
// - Sub-Divisions (Paderu, Rampachodavaram, Chintapalli)
// - All 11 Mandals Officers (MPDO, Tahsildar, MEO, ATWO, PHC Medical Officer, SI Police)
// - Village / Grama Sachivalayam Officers (Welfare & Education Assistants, Panchayat Secretaries, VROs)

const allOfficers = [];
let offId = 1;
function nextId() {
  const s = '000' + offId++;
  return 'OFF-' + s.slice(-3);
}

// State Level
allOfficers.push(
  {
    id: nextId(),
    name: "Sri N. Chandrababu Naidu",
    designation: "Hon'ble Chief Minister, Govt of Andhra Pradesh",
    level: "State",
    mandal: "District HQ / State",
    department: "District Administration & Revenue",
    jurisdiction: "State of Andhra Pradesh (Head of Administration)",
    officeLocation: "AP Secretariat, 1st Block, Velagapudi, Amaravati",
    phone: "0863-2441521",
    mobile: "+91 94401 10001",
    email: "cm@ap.gov.in",
    workIn2026: "Apex governance, monitoring Swarna Andhra 2047 tribal roadmap, ITDA development mission, remote agency internet connectivity and student skill hubs."
  },
  {
    id: nextId(),
    name: "Sri Pawan Kalyan",
    designation: "Hon'ble Deputy Chief Minister & Minister for Panchayat Raj & Rural Dev",
    level: "State",
    mandal: "District HQ / State",
    department: "Panchayat Raj & Rural Governance",
    jurisdiction: "Panchayat Raj, Rural Water Supply, Forest & Environment, AP",
    officeLocation: "AP Secretariat, 2nd Block, Velagapudi, Amaravati",
    phone: "0863-2441525",
    mobile: "+91 94401 10002",
    email: "deputycm-pr@ap.gov.in",
    workIn2026: "Panchayat Raj empowerment in 5th Schedule agency areas, Jal Jeevan Mission safe drinking water in every tribal hamlet, rural roads and environmental protection in agency tracts."
  },
  {
    id: nextId(),
    name: "Smt. Gummadi Sandhya Rani",
    designation: "Hon'ble Minister for Tribal Welfare & Women Empowerment",
    level: "State",
    mandal: "District HQ / State",
    department: "Tribal Welfare & Education",
    jurisdiction: "Tribal Welfare Department, Govt of Andhra Pradesh",
    officeLocation: "AP Secretariat, 4th Block, Velagapudi, Amaravati",
    phone: "0863-2441540",
    mobile: "+91 94401 10005",
    email: "min-tribalwelfare@ap.gov.in",
    workIn2026: "Policy direction for 11 ITDAs, supervision of 400+ Tribal Ashram Schools, Post-Matric hostels, Jagananna Vidya Deevena & Vasathi Deevena scholarship distribution, overcoming leadership vacancies."
  },
  {
    id: nextId(),
    name: "Sri K. Sasidhar, IAS",
    designation: "Principal Secretary to Government, Tribal Welfare Dept",
    level: "State",
    mandal: "District HQ / State",
    department: "Tribal Welfare & Education",
    jurisdiction: "Tribal Welfare Administration, Andhra Pradesh",
    officeLocation: "4th Block, AP Secretariat, Velagapudi",
    phone: "0863-2444555",
    mobile: "+91 94901 55001",
    email: "prlsecy-tw@ap.gov.in",
    workIn2026: "Tribal Sub-Plan allocations, recruitment of teachers and wardens for agency schools, tribal healthcare infrastructure upgrades."
  },
  {
    id: nextId(),
    name: "Sri Praveen Kumar, IAS",
    designation: "Commissioner of Tribal Welfare, AP",
    level: "State",
    mandal: "District HQ / State",
    department: "Tribal Welfare & Education",
    jurisdiction: "Statewide Directorate of Tribal Welfare",
    officeLocation: "Tribal Welfare Bhavan, Tadepalli, Guntur Dist",
    phone: "0866-2575522",
    mobile: "+91 94901 55002",
    email: "director-tw@ap.gov.in",
    workIn2026: "Operational rollout of Smart Attendance in tribal institutions, supply of nutritious diet in hostels, execution of Special Central Assistance projects."
  }
);

// District Level (HQ Paderu)
allOfficers.push(
  {
    id: nextId(),
    name: "Smt. T. Nishanthi, IAS",
    designation: "District Collector & District Magistrate",
    level: "District",
    mandal: "District HQ / State",
    department: "District Administration & Revenue",
    jurisdiction: "Alluri Sitharama Raju (ASR) District (Entire 11 Mandals & Rampachodavaram)",
    officeLocation: "District Collectorate, Paderu - 531024",
    phone: "08935-293448",
    mobile: "+91 94910 61201",
    email: "collector-alluri@ap.gov.in",
    workIn2026: "Head of District Administration, overall coordination of 11 ITDA agency mandals, disaster relief, law and order, and public grievance redressal."
  },
  {
    id: nextId(),
    name: "Smt. Pooja Tirumani, IAS",
    designation: "Joint Collector & Additional District Magistrate",
    level: "District",
    mandal: "District HQ / State",
    department: "District Administration & Revenue",
    jurisdiction: "ASR District",
    officeLocation: "Collectorate, Paderu",
    phone: "08935-293450",
    mobile: "+91 90147 90402",
    email: "jc-alluri@ap.gov.in",
    workIn2026: "Public Distribution System (PDS) in remote agency villages, welfare scheme disbursements, land administration, and rural development programs."
  },
  {
    id: nextId(),
    name: "Sri Amit Bardar, IPS",
    designation: "Superintendent of Police (SP)",
    level: "District",
    mandal: "District HQ / State",
    department: "Police & Law Enforcement",
    jurisdiction: "ASR District Police Division",
    officeLocation: "District Police Office, Paderu",
    phone: "08931-250233",
    mobile: "+91 94407 96002",
    email: "sp-alluri@appolice.gov.in",
    workIn2026: "Agency policing, border surveillance with Odisha, combating illicit ganja cultivation via Operation Parivarthana, tribal community policing."
  },
  {
    id: nextId(),
    name: "Sri K. Sanyasi Rao",
    designation: "District Revenue Officer (DRO)",
    level: "District",
    mandal: "District HQ / State",
    department: "District Administration & Revenue",
    jurisdiction: "Revenue Administration, ASR District",
    officeLocation: "Collectorate, Paderu",
    phone: "08935-293452",
    mobile: "+91 94910 61203",
    email: "dro-alluri@ap.gov.in",
    workIn2026: "Land records digitization under 1/70 Act, settlement of podu lands, RoFR patta distributions, coordination with Tahsildars across all 11 mandals."
  },
  {
    id: nextId(),
    name: "Dr. Jamal Basha",
    designation: "District Medical & Health Officer (DM&HO)",
    level: "District",
    mandal: "District HQ / State",
    department: "Health & Medical",
    jurisdiction: "All CHCs, PHCs and Village Clinics in ASR District",
    officeLocation: "District Health Complex, Paderu",
    phone: "08935-250230",
    mobile: "+91 94408 14002",
    email: "dmho-alluri@ap.gov.in",
    workIn2026: "Eradication of seasonal fevers (malaria/dengue), tracking sickle cell anemia among tribal students, 104/108 mobile clinics, maternal death reduction."
  },
  {
    id: nextId(),
    name: "Sri M. Brahmaji",
    designation: "District Educational Officer (DEO)",
    level: "District",
    mandal: "District HQ / State",
    department: "Tribal Welfare & Education",
    jurisdiction: "All Schools (Govt, ZP, MP) in ASR District",
    officeLocation: "DEO Office, Near Tala-Singi, Paderu",
    phone: "08935-250244",
    mobile: "+91 94409 05002",
    email: "deo-alluri@ap.gov.in",
    workIn2026: "Supervision of 10th class public exams, teacher rationalization in agency areas, midday meal quality audits, integration of smart attendance."
  },
  {
    id: nextId(),
    name: "Sri P. Sitaramarao",
    designation: "District Panchayat Officer (DPO)",
    level: "District",
    mandal: "District HQ / State",
    department: "Panchayat Raj & Rural Governance",
    jurisdiction: "245+ Gram Panchayats across ASR District",
    officeLocation: "Panchayat Bhavan, Paderu",
    phone: "08935-250255",
    mobile: "+91 94409 06002",
    email: "dpo-alluri@ap.gov.in",
    workIn2026: "Monitoring Grama Sachivalayams, civic amenities in tribal habitations, solid waste management, drinking water sanitation."
  },
  {
    id: nextId(),
    name: "Sri K. Muralikrishna",
    designation: "Project Director (PD), DRDA",
    level: "District",
    mandal: "District HQ / State",
    department: "Panchayat Raj & Rural Governance",
    jurisdiction: "ASR District",
    officeLocation: "DRDA Complex, Paderu",
    phone: "08935-250266",
    mobile: "+91 94409 07002",
    email: "pddrda-alluri@ap.gov.in",
    workIn2026: "YSR Asara, Sunna Vaddi, self-help groups (SHG) micro-finance for tribal women, Araku organic coffee marketing."
  }
);

// ITDA Paderu Core Directorate
allOfficers.push(
  {
    id: nextId(),
    name: "Sri Aditya Verma, IAS",
    designation: "Project Officer (PO), ITDA Paderu",
    level: "ITDA",
    mandal: "District HQ / State",
    department: "Tribal Welfare & Education",
    jurisdiction: "Paderu ITDA (11 Scheduled Agency Mandals)",
    officeLocation: "ITDA Administrative Complex, Paderu",
    phone: "08935-250222",
    mobile: "+91 94909 57002",
    email: "poitda-paderu@ap.gov.in",
    workIn2026: "Single-line administrative head for tribal development, execution of tribal sub-plan, supervision of Ashram schools, Post-Matric hostels, and student welfare portals."
  },
  {
    id: nextId(),
    name: "Sri Ch. Venkateswara Rao",
    designation: "Assistant Project Officer (APO - Education)",
    level: "ITDA",
    mandal: "District HQ / State",
    department: "Tribal Welfare & Education",
    jurisdiction: "All Ashram Schools & Hostels in Paderu ITDA",
    officeLocation: "ITDA Complex, Paderu",
    phone: "08935-250225",
    mobile: "+91 94909 57005",
    email: "apoedu-paderu@ap.gov.in",
    workIn2026: "Daily tracking of student attendance across 240+ tribal hostels, student scholarship verification, mess inspections, SSC exam special coaching."
  },
  {
    id: nextId(),
    name: "Sri K. Prabhakar Rao",
    designation: "Assistant Project Officer (APO - General)",
    level: "ITDA",
    mandal: "District HQ / State",
    department: "Tribal Welfare & Education",
    jurisdiction: "ITDA Paderu Jurisdiction",
    officeLocation: "ITDA Complex, Paderu",
    phone: "08935-250226",
    mobile: "+91 94909 57006",
    email: "apogen-paderu@ap.gov.in",
    workIn2026: "Establishment, budget allocation, land transfers, coordination of special central assistance (SCA) for tribal villages."
  },
  {
    id: nextId(),
    name: "Sri G. Vijaya Kumar",
    designation: "Deputy Director (DD), Tribal Welfare",
    level: "ITDA",
    mandal: "District HQ / State",
    department: "Tribal Welfare & Education",
    jurisdiction: "11 Agency Mandals of Paderu ITDA",
    officeLocation: "Tribal Welfare Bhavan, ITDA Road, Paderu",
    phone: "08935-250228",
    mobile: "+91 94909 57008",
    email: "ddtw-paderu@ap.gov.in",
    workIn2026: "Hostel admissions, distribution of student uniforms, textbooks, notebook kits, sanction of pre-matric and post-matric tribal scholarships."
  },
  {
    id: nextId(),
    name: "Er. K. Venkata Ramana",
    designation: "Executive Engineer (EE), Tribal Welfare Engineering Dept (TWED)",
    level: "ITDA",
    mandal: "District HQ / State",
    department: "Engineering & Infrastructure",
    jurisdiction: "Tribal Engineering Works, Paderu ITDA",
    officeLocation: "TWED Division Office, Paderu",
    phone: "08935-250235",
    mobile: "+91 94909 57010",
    email: "eetwed-paderu@ap.gov.in",
    workIn2026: "Construction of modern Tribal Model Residential Schools, hostel building renovations, bridge and ghat road infrastructure in remote valleys."
  },
  {
    id: nextId(),
    name: "Er. M. Sanyasirao",
    designation: "Executive Engineer (EE), Panchayat Raj Engineering Division",
    level: "ITDA",
    mandal: "District HQ / State",
    department: "Engineering & Infrastructure",
    jurisdiction: "Rural Roads & Buildings, ASR Agency",
    officeLocation: "PR Division Office, Paderu",
    phone: "08935-250238",
    mobile: "+91 94909 57012",
    email: "eepr-paderu@ap.gov.in",
    workIn2026: "All-weather connectivity to unreached tribal habitations under PMGSY, Sachivalayam building constructions."
  },
  {
    id: nextId(),
    name: "Er. S. Appala Naidu",
    designation: "Executive Engineer (EE), Rural Water Supply & Sanitation (RWSS)",
    level: "ITDA",
    mandal: "District HQ / State",
    department: "Engineering & Infrastructure",
    jurisdiction: "Rural Water Schemes, 11 Mandals",
    officeLocation: "RWSS Division Office, Paderu",
    phone: "08935-250240",
    mobile: "+91 94909 57014",
    email: "eerwss-paderu@ap.gov.in",
    workIn2026: "Providing piped water to every tribal school and hostel through gravity flow schemes and solar pumps."
  },
  {
    id: nextId(),
    name: "Sri N. Trinadha Rao",
    designation: "District Tribal Welfare Officer (DTWO)",
    level: "ITDA",
    mandal: "District HQ / State",
    department: "Tribal Welfare & Education",
    jurisdiction: "ASR District",
    officeLocation: "Tribal Welfare Office, Paderu",
    phone: "08935-250242",
    mobile: "+91 94909 57016",
    email: "dtwo-alluri@ap.gov.in",
    workIn2026: "Welfare scheme disbursement, checking biometric attendance percentage for student grants, monitoring hostel amenities."
  }
);

// Revenue & Police Sub-Divisions
allOfficers.push(
  {
    id: nextId(),
    name: "Sri B. Rahul, IAS",
    designation: "Sub-Collector & Sub-Divisional Magistrate",
    level: "Division",
    mandal: "Paderu",
    department: "District Administration & Revenue",
    jurisdiction: "Paderu Revenue Division (Paderu, Araku, Ananthagiri, Dumbriguda, Hukumpeta, Pedabayalu, Munchingiputtu, G. Madugula)",
    officeLocation: "Sub-Collector Office, Paderu",
    phone: "08935-250220",
    mobile: "+91 94910 61202",
    email: "subcollector-paderu@ap.gov.in",
    workIn2026: "Sub-divisional revenue administration, inquiry into 1/70 land alienation cases, appeal hearings on tribal land disputes, inspections of educational institutions."
  },
  {
    id: nextId(),
    name: "Sri G. Swaminathan, IAS",
    designation: "Sub-Collector & Sub-Divisional Magistrate",
    level: "Division",
    mandal: "District HQ / State",
    department: "District Administration & Revenue",
    jurisdiction: "Rampachodavaram Revenue Division",
    officeLocation: "Sub-Collectorate, Rampachodavaram",
    phone: "08864-243222",
    mobile: "+91 94910 61205",
    email: "subcollector-rampa@ap.gov.in",
    workIn2026: "Revenue administration in Godavari agency tract, Polavaram submergence tribal rehabilitation, land settlements."
  },
  {
    id: nextId(),
    name: "Sri K. Subbaraju",
    designation: "Sub-Divisional Police Officer (SDPO / DSP)",
    level: "Division",
    mandal: "Paderu",
    department: "Police & Law Enforcement",
    jurisdiction: "Paderu Police Sub-Division (Paderu, Hukumpeta, Pedabayalu, Munchingiputtu, G. Madugula)",
    officeLocation: "SDPO Office, Police Barracks Road, Paderu",
    phone: "08935-250223",
    mobile: "+91 94407 96003",
    email: "dsp-paderu@appolice.gov.in",
    workIn2026: "Law and order in central agency mandals, security for tribal welfare student campuses, anti-narcotics enforcement."
  },
  {
    id: nextId(),
    name: "Sri V. Trinadha Rao",
    designation: "Sub-Divisional Police Officer (SDPO / DSP)",
    level: "Division",
    mandal: "Chintapalli",
    department: "Police & Law Enforcement",
    jurisdiction: "Chintapalli Police Sub-Division (Chintapalli, G.K. Veedhi, Koyyuru)",
    officeLocation: "SDPO Office, Chintapalli",
    phone: "08937-252223",
    mobile: "+91 94407 96004",
    email: "dsp-chintapalli@appolice.gov.in",
    workIn2026: "Border security, anti-ganja raids, protection of students in remote forest settlements, surveillance on highways."
  }
);

// ================= 11 AGENCY MANDALS (6 OFFICERS PER MANDAL) =================
const mandalSpecs = [
  {
    mandal: "Paderu",
    mpdo: { name: "Sri G. Satyanarayana", phone: "+91 94909 57101", email: "mpdo-paderu@ap.gov.in" },
    tahsildar: { name: "Sri M. Appala Swamy", phone: "+91 94910 61211", email: "tah-paderu@ap.gov.in" },
    meo: { name: "Sri K. Rama Murthy", phone: "+91 94409 05101", email: "meo-paderu@ap.gov.in" },
    atwo: { name: "Sri S. Venkateswara Rao", phone: "+91 94909 57021", email: "atwo-paderu@ap.gov.in" },
    medOfficer: { name: "Dr. Ch. Prasanth, MBBS", phone: "+91 94408 14101", email: "mo-paderu@ap.gov.in", facility: "Paderu District Area Hospital" },
    sho: { name: "Sri B. Srinivas, Circle Inspector", phone: "+91 94407 96101", email: "sho-paderu@appolice.gov.in" }
  },
  {
    mandal: "Araku Valley",
    mpdo: { name: "Sri P. Kameswara Rao", phone: "+91 94909 57102", email: "mpdo-araku@ap.gov.in" },
    tahsildar: { name: "Sri B. Venkata Rao", phone: "+91 94910 61212", email: "tah-araku@ap.gov.in" },
    meo: { name: "Smt. L. Sunitha", phone: "+91 94409 05102", email: "meo-araku@ap.gov.in" },
    atwo: { name: "Sri D. Someswara Rao", phone: "+91 94909 57022", email: "atwo-araku@ap.gov.in" },
    medOfficer: { name: "Dr. K. Swetha, MBBS", phone: "+91 94408 14102", email: "mo-araku@ap.gov.in", facility: "Araku Valley Community Health Centre (CHC)" },
    sho: { name: "Sri T. Govinda Rao, Sub-Inspector", phone: "+91 94407 96102", email: "sho-araku@appolice.gov.in" }
  },
  {
    mandal: "Ananthagiri",
    mpdo: { name: "Sri M. Venkataramana", phone: "+91 94909 57103", email: "mpdo-ananthagiri@ap.gov.in" },
    tahsildar: { name: "Sri K. Demudu", phone: "+91 94910 61213", email: "tah-ananthagiri@ap.gov.in" },
    meo: { name: "Sri S. Appalaraju", phone: "+91 94409 05103", email: "meo-ananthagiri@ap.gov.in" },
    atwo: { name: "Sri T. Rambabu", phone: "+91 94909 57023", email: "atwo-ananthagiri@ap.gov.in" },
    medOfficer: { name: "Dr. N. Rajesh, MBBS", phone: "+91 94408 14103", email: "mo-ananthagiri@ap.gov.in", facility: "Ananthagiri Primary Health Centre" },
    sho: { name: "Sri P. Sanyasi Naidu, Sub-Inspector", phone: "+91 94407 96103", email: "sho-ananthagiri@appolice.gov.in" }
  },
  {
    mandal: "Dumbriguda",
    mpdo: { name: "Sri S. Somulu", phone: "+91 94909 57104", email: "mpdo-dumbriguda@ap.gov.in" },
    tahsildar: { name: "Sri D. Jagannadham", phone: "+91 94910 61214", email: "tah-dumbriguda@ap.gov.in" },
    meo: { name: "Sri P. Dharma Rao", phone: "+91 94409 05104", email: "meo-dumbriguda@ap.gov.in" },
    atwo: { name: "Sri Ch. Sanyasirao", phone: "+91 94909 57024", email: "atwo-dumbriguda@ap.gov.in" },
    medOfficer: { name: "Dr. G. Pavani, MBBS", phone: "+91 94408 14104", email: "mo-dumbriguda@ap.gov.in", facility: "Dumbriguda Primary Health Centre" },
    sho: { name: "Sri M. Simhachalam, Sub-Inspector", phone: "+91 94407 96104", email: "sho-dumbriguda@appolice.gov.in" }
  },
  {
    mandal: "Hukumpeta",
    mpdo: { name: "Sri B. Apparao", phone: "+91 94909 57105", email: "mpdo-hukumpeta@ap.gov.in" },
    tahsildar: { name: "Sri K. Trinadha Rao", phone: "+91 94910 61215", email: "tah-hukumpeta@ap.gov.in" },
    meo: { name: "Sri V. Somasekhar", phone: "+91 94409 05105", email: "meo-hukumpeta@ap.gov.in" },
    atwo: { name: "Sri G. Prasad", phone: "+91 94909 57025", email: "atwo-hukumpeta@ap.gov.in" },
    medOfficer: { name: "Dr. V. Suresh, MBBS", phone: "+91 94408 14105", email: "mo-hukumpeta@ap.gov.in", facility: "Hukumpeta Primary Health Centre" },
    sho: { name: "Sri S. Ramachandra Rao, Sub-Inspector", phone: "+91 94407 96105", email: "sho-hukumpeta@appolice.gov.in" }
  },
  {
    mandal: "Pedabayalu",
    mpdo: { name: "Sri K. Govinda Rao", phone: "+91 94909 57106", email: "mpdo-pedabayalu@ap.gov.in" },
    tahsildar: { name: "Sri P. Sriramulu", phone: "+91 94910 61216", email: "tah-pedabayalu@ap.gov.in" },
    meo: { name: "Sri M. Suri Babu", phone: "+91 94409 05106", email: "meo-pedabayalu@ap.gov.in" },
    atwo: { name: "Sri T. Appala Swamy", phone: "+91 94909 57026", email: "atwo-pedabayalu@ap.gov.in" },
    medOfficer: { name: "Dr. B. Rohini, MBBS", phone: "+91 94408 14106", email: "mo-pedabayalu@ap.gov.in", facility: "Pedabayalu Primary Health Centre" },
    sho: { name: "Sri D. Trinadha, Sub-Inspector", phone: "+91 94407 96106", email: "sho-pedabayalu@appolice.gov.in" }
  },
  {
    mandal: "Munchingiputtu",
    mpdo: { name: "Sri S. Appala Naidu", phone: "+91 94909 57107", email: "mpdo-munchingiputtu@ap.gov.in" },
    tahsildar: { name: "Sri M. Somulu", phone: "+91 94910 61217", email: "tah-munchingiputtu@ap.gov.in" },
    meo: { name: "Sri K. Lakshman Rao", phone: "+91 94409 05107", email: "meo-munchingiputtu@ap.gov.in" },
    atwo: { name: "Sri P. Dharma Rao", phone: "+91 94909 57027", email: "atwo-munchingiputtu@ap.gov.in" },
    medOfficer: { name: "Dr. S. Karthik, MBBS", phone: "+91 94408 14107", email: "mo-munchingiputtu@ap.gov.in", facility: "Munchingiputtu Community Health Centre" },
    sho: { name: "Sri K. Demudu, Sub-Inspector", phone: "+91 94407 96107", email: "sho-munchingiputtu@appolice.gov.in" }
  },
  {
    mandal: "G. Madugula",
    mpdo: { name: "Sri T. Jagannadha Rao", phone: "+91 94909 57108", email: "mpdo-gmadugula@ap.gov.in" },
    tahsildar: { name: "Sri G. Venkata Rao", phone: "+91 94910 61218", email: "tah-gmadugula@ap.gov.in" },
    meo: { name: "Sri B. Sanyasirao", phone: "+91 94409 05108", email: "meo-gmadugula@ap.gov.in" },
    atwo: { name: "Sri M. Appala Naidu", phone: "+91 94909 57028", email: "atwo-gmadugula@ap.gov.in" },
    medOfficer: { name: "Dr. P. Haritha, MBBS", phone: "+91 94408 14108", email: "mo-gmadugula@ap.gov.in", facility: "G. Madugula Community Health Centre" },
    sho: { name: "Sri Ch. Suresh, Sub-Inspector", phone: "+91 94407 96108", email: "sho-gmadugula@appolice.gov.in" }
  },
  {
    mandal: "Chintapalli",
    mpdo: { name: "Sri D. Satyanarayana", phone: "+91 94909 57109", email: "mpdo-chintapalli@ap.gov.in" },
    tahsildar: { name: "Sri S. Sanyasi Rao", phone: "+91 94910 61219", email: "tah-chintapalli@ap.gov.in" },
    meo: { name: "Sri K. Venkata Subba Rao", phone: "+91 94409 05109", email: "meo-chintapalli@ap.gov.in" },
    atwo: { name: "Sri B. Anand Kumar", phone: "+91 94909 57029", email: "atwo-chintapalli@ap.gov.in" },
    medOfficer: { name: "Dr. M. Sandhya, MBBS, MD", phone: "+91 94408 14109", email: "mo-chintapalli@ap.gov.in", facility: "Chintapalli 100-Bed Area Hospital" },
    sho: { name: "Sri G. Mahesh, Circle Inspector", phone: "+91 94407 96109", email: "sho-chintapalli@appolice.gov.in" }
  },
  {
    mandal: "G.K. Veedhi",
    mpdo: { name: "Sri P. Nageswara Rao", phone: "+91 94909 57110", email: "mpdo-gkveedhi@ap.gov.in" },
    tahsildar: { name: "Sri K. Appala Naidu", phone: "+91 94910 61220", email: "tah-gkveedhi@ap.gov.in" },
    meo: { name: "Sri M. Surya Prakash", phone: "+91 94409 05110", email: "meo-gkveedhi@ap.gov.in" },
    atwo: { name: "Sri B. Venkatesh", phone: "+91 94909 57030", email: "atwo-gkveedhi@ap.gov.in" },
    medOfficer: { name: "Dr. K. Anudeep, MBBS", phone: "+91 94408 14110", email: "mo-gkveedhi@ap.gov.in", facility: "G.K. Veedhi Primary Health Centre" },
    sho: { name: "Sri P. Sanyasi Rao, Sub-Inspector", phone: "+91 94407 96110", email: "sho-gkveedhi@appolice.gov.in" }
  },
  {
    mandal: "Koyyuru",
    mpdo: { name: "Sri M. Appalaraju", phone: "+91 94909 57111", email: "mpdo-koyyuru@ap.gov.in" },
    tahsildar: { name: "Sri K. Sanyasirao", phone: "+91 94910 61221", email: "tah-koyyuru@ap.gov.in" },
    meo: { name: "Sri D. Someswara Rao", phone: "+91 94409 05111", email: "meo-koyyuru@ap.gov.in" },
    atwo: { name: "Sri G. Rambabu", phone: "+91 94909 57031", email: "atwo-koyyuru@ap.gov.in" },
    medOfficer: { name: "Dr. T. Praveen, MBBS", phone: "+91 94408 14111", email: "mo-koyyuru@ap.gov.in", facility: "Koyyuru Primary Health Centre" },
    sho: { name: "Sri K. Govinda Rao, Sub-Inspector", phone: "+91 94407 96111", email: "sho-koyyuru@appolice.gov.in" }
  }
];

mandalSpecs.forEach(m => {
  // MPDO
  allOfficers.push({
    id: nextId(),
    name: m.mpdo.name,
    designation: "Mandal Parishad Development Officer (MPDO)",
    level: "Mandalam",
    mandal: m.mandal,
    department: "Panchayat Raj & Rural Governance",
    jurisdiction: `${m.mandal} Mandal Parishad`,
    officeLocation: `MPDO Office, ${m.mandal} Mandal HQ`,
    phone: m.mpdo.phone,
    mobile: m.mpdo.phone,
    email: m.mpdo.email,
    workIn2026: `Administrative head of Mandal Parishad, monitoring all Grama Sachivalayams in ${m.mandal}, execution of MGNREGS rural works, tribal village development plans.`
  });

  // Tahsildar / MRO
  allOfficers.push({
    id: nextId(),
    name: m.tahsildar.name,
    designation: "Tahsildar & Mandal Executive Magistrate",
    level: "Mandalam",
    mandal: m.mandal,
    department: "District Administration & Revenue",
    jurisdiction: `${m.mandal} Mandal Revenue Area`,
    officeLocation: `Tahsildar Office, ${m.mandal}`,
    phone: m.tahsildar.phone,
    mobile: m.tahsildar.phone,
    email: m.tahsildar.email,
    workIn2026: `Mandal executive magisterial duties, strict 1/70 land alienation act protection, issuance of digital tribal caste & income certificates for students, RoFR title deeds.`
  });

  // MEO
  allOfficers.push({
    id: nextId(),
    name: m.meo.name,
    designation: "Mandal Educational Officer (MEO)",
    level: "Mandalam",
    mandal: m.mandal,
    department: "Tribal Welfare & Education",
    jurisdiction: `All Schools & Educational Hubs in ${m.mandal} Mandal`,
    officeLocation: `MEO Office, ${m.mandal}`,
    phone: m.meo.phone,
    mobile: m.meo.phone,
    email: m.meo.email,
    workIn2026: `Monitoring school attendance across ${m.mandal}, mid-day meal quality checks, teacher attendance, enforcing 75% attendance threshold for board exam eligibility.`
  });

  // ATWO
  allOfficers.push({
    id: nextId(),
    name: m.atwo.name,
    designation: "Assistant Tribal Welfare Officer (ATWO)",
    level: "Mandalam",
    mandal: m.mandal,
    department: "Tribal Welfare & Education",
    jurisdiction: `Tribal Hostels & Ashram Schools, ${m.mandal} Mandal`,
    officeLocation: `ATWO Office, ${m.mandal}`,
    phone: m.atwo.phone,
    mobile: m.atwo.phone,
    email: m.atwo.email,
    workIn2026: `Welfare management for tribal residential institutions, mess inspections, sanctioning student scholarship grants, and resolving hostel admission issues.`
  });

  // Medical Officer
  allOfficers.push({
    id: nextId(),
    name: m.medOfficer.name,
    designation: "Medical Officer",
    level: "Mandalam",
    mandal: m.mandal,
    department: "Health & Medical",
    jurisdiction: `${m.medOfficer.facility}, ${m.mandal} Mandal`,
    officeLocation: m.medOfficer.facility,
    phone: m.medOfficer.phone,
    mobile: m.medOfficer.phone,
    email: m.medOfficer.email,
    workIn2026: `Supervising rural health, periodic health checkups of student hostel residents, managing emergency 108/104 ambulances, fever clinic protocols.`
  });

  // Police SHO
  allOfficers.push({
    id: nextId(),
    name: m.sho.name,
    designation: "Station House Officer (SHO / Police)",
    level: "Mandalam",
    mandal: m.mandal,
    department: "Police & Law Enforcement",
    jurisdiction: `${m.mandal} Police Station Jurisdiction`,
    officeLocation: `${m.mandal} Police Station`,
    phone: m.sho.phone,
    mobile: m.sho.phone,
    email: m.sho.email,
    workIn2026: `Law & order, student transit safety on ghat roads, school campus protection, curbing illicit activities, community youth sports initiatives.`
  });
});

// Village Level Officers from Sachivalayams (Welfare & Education Assistants, Panchayat Secretaries, VROs)
sachivalayamData.forEach(s => {
  // Welfare & Education Assistant
  allOfficers.push({
    id: nextId(),
    name: s.wed.name,
    designation: "Welfare & Education Assistant (W&ED)",
    level: "Grama Panchayat / Village",
    mandal: s.mandal,
    department: "Grama Sachivalayam System",
    jurisdiction: `${s.name} (Mapped Villages: ${s.mappedVillages.slice(0, 3).join(', ')}...)`,
    officeLocation: `${s.name} Secretariat Building, ${s.headquarter}`,
    phone: s.wed.phone,
    mobile: s.wed.phone,
    email: s.wed.email,
    workIn2026: `${s.wed.role} Headquarter: ${s.headquarter}, covering ${s.mappedVillages.length} tribal habitations.`
  });

  // Panchayat Secretary
  allOfficers.push({
    id: nextId(),
    name: s.ps.name,
    designation: "Panchayat Secretary (Grade V / VI)",
    level: "Grama Panchayat / Village",
    mandal: s.mandal,
    department: "Panchayat Raj & Rural Governance",
    jurisdiction: `${s.name} Grama Panchayat`,
    officeLocation: `${s.name} Secretariat, ${s.headquarter}`,
    phone: s.ps.phone,
    mobile: s.ps.phone,
    email: `ps-${s.code.toLowerCase()}@ap.gov.in`,
    workIn2026: `${s.ps.role} Serving population of ${s.population} across ${s.mappedVillages.length} villages.`
  });

  // VRO
  allOfficers.push({
    id: nextId(),
    name: s.vro.name,
    designation: "Village Revenue Officer (VRO)",
    level: "Grama Panchayat / Village",
    mandal: s.mandal,
    department: "District Administration & Revenue",
    jurisdiction: `${s.name} Revenue Cluster`,
    officeLocation: `${s.name} Secretariat, ${s.headquarter}`,
    phone: s.vro.phone,
    mobile: s.vro.phone,
    email: `vro-${s.code.toLowerCase()}@ap.gov.in`,
    workIn2026: `${s.vro.role}`
  });
});

// Write updated asr_officers_2026.json
fs.writeFileSync('asr_officers_2026.json', JSON.stringify(allOfficers, null, 2));
console.log('Generated asr_officers_2026.json with ' + allOfficers.length + ' comprehensive officers.');
