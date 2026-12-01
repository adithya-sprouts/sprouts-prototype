// Sample records preserved from the 23 September Vercel release; not a live CRM feed.
const peopleData = {
  "contacts": [
    {
      "name": "Anita Rao",
      "title": "VP RevOps",
      "role": "Economic Buyer",
      "score": 94,
      "email": "anita.r@philips.com",
      "phone": "+1 415-555-0142",
      "activity": "4m ago",
      "segment": "Pricing-intent",
      "tags": [
        "Champion",
        "Priority"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/09CTKV8NC28C0037QZ1H6XNYRR.png",
      "dept": "Revenue Operations",
      "sen": "VP"
    },
    {
      "name": "Marcus Lee",
      "title": "Director, Demand Gen",
      "role": "Champion",
      "score": 90,
      "email": "m.lee@philips.com",
      "phone": "+44 20-7946-0958",
      "activity": "2h ago",
      "segment": "ABM Tier 1",
      "tags": [
        "Champion"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/6M7Y30K66K58PXR1XET703Q4KN.png",
      "dept": "Demand Generation",
      "sen": "Director"
    },
    {
      "name": "Sara Klein",
      "title": "CMO",
      "role": "Decision Maker",
      "score": 86,
      "email": "s.klein@philips.com",
      "phone": "—",
      "activity": "1d ago",
      "segment": "Enterprise",
      "tags": [
        "Decision Maker"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/0Y9M0EZ8J1GHHWCND8AZ5AJK7B.png",
      "dept": "Marketing",
      "sen": "C-Suite"
    },
    {
      "name": "Aminata Ndiaye",
      "title": "Director, GTM Engineering",
      "role": "User",
      "score": 79,
      "email": "a.ndiaye@philips.com",
      "phone": "—",
      "activity": "2w ago",
      "segment": "—",
      "tags": [],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/1KQGAWCXWGF7D8P55D3RQTHWFJ.png",
      "dept": "GTM Engineering",
      "sen": "Director"
    },
    {
      "name": "David Okafor",
      "title": "SVP Data & Analytics",
      "role": "Technical Buyer",
      "score": 88,
      "email": "d.okafor@philips.com",
      "phone": "+31 20-555-0173",
      "activity": "6d ago",
      "segment": "Enterprise",
      "tags": [
        "Priority"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/39Z1NR579WNWVA3M43F9TQ91WE.png",
      "dept": "Data & Analytics",
      "sen": "C-Suite"
    },
    {
      "name": "Priya Raman",
      "title": "Sr. Director, GTM Engineering CoE",
      "role": "Champion",
      "score": 92,
      "email": "p.raman@philips.com",
      "phone": "+31 20-555-0119",
      "activity": "6d ago",
      "segment": "Pricing-intent",
      "tags": [
        "Champion"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/18AN7C6B396A3V1F8PSFA13EMF.png",
      "dept": "GTM Engineering",
      "sen": "Director"
    },
    {
      "name": "Joris Veldhuis",
      "title": "VP Procurement, Digital",
      "role": "Procurement",
      "score": 71,
      "email": "j.veldhuis@philips.com",
      "phone": "+31 20-555-0188",
      "activity": "3w ago",
      "segment": "—",
      "tags": [
        "Blocker"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/7BFBPMR1W6F4C664J50JZZWW8G.png",
      "dept": "Procurement",
      "sen": "VP"
    },
    {
      "name": "Marcus Chen",
      "title": "VP AI SDR Program",
      "role": "Program Owner",
      "score": 84,
      "email": "m.chen@philips.com",
      "phone": "—",
      "activity": "1mo ago",
      "segment": "ABM Tier 1",
      "tags": [
        "Priority"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/6A5NP1Z5PS725G5194TYQ73M33.png",
      "dept": "AI Programs",
      "sen": "VP"
    }
  ],
  "suggested": [
    {
      "name": "Marije van Dijk",
      "title": "VP Digital Health Platforms",
      "score": 92,
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/0Y9M0EZ8J1GHHWCND8AZ5AJK7B.png",
      "why": "Owns the platform roadmap named in the RFP; two directs already engaged."
    },
    {
      "name": "Rahul Shetty",
      "title": "Director, Enterprise Architecture",
      "score": 88,
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/39Z1NR579WNWVA3M43F9TQ91WE.png",
      "why": "Technical gatekeeper on integration reviews for the imaging workload."
    },
    {
      "name": "Anna Keller",
      "title": "Head of Procurement, EMEA",
      "score": 85,
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/1KQGAWCXWGF7D8P55D3RQTHWFJ.png",
      "why": "Signs software agreements above €500K at the operating entity."
    },
    {
      "name": "Jonas Thiel",
      "title": "Senior Manager, Clinical Informatics",
      "score": 81,
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/6M7Y30K66K58PXR1XET703Q4KN.png",
      "why": "Ran the pilot evaluation cited in the Q2 renewal note."
    },
    {
      "name": "Priya Chandran",
      "title": "Director, Data Governance",
      "score": 79,
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/18AN7C6B396A3V1F8PSFA13EMF.png",
      "why": "Named on the compliance review that blocked the last vendor."
    },
    {
      "name": "Lucas Moreau",
      "title": "VP Operations, Connected Care",
      "score": 77,
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/7BFBPMR1W6F4C664J50JZZWW8G.png",
      "why": "Budget owner for remote monitoring expansion in France."
    },
    {
      "name": "Sofia Weber",
      "title": "Program Lead, AI Diagnostics",
      "score": 74,
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/09CTKV8NC28C0037QZ1H6XNYRR.png",
      "why": "Publishes the evaluation criteria your product scores well on."
    },
    {
      "name": "David Ng",
      "title": "Director IT, APAC",
      "score": 71,
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/6A5NP1Z5PS725G5194TYQ73M33.png",
      "why": "Owns the Kuala Lumpur rollout tied to the subsidiary expansion."
    },
    {
      "name": "Elena Batista",
      "title": "Manager, Vendor Risk",
      "score": 68,
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/39Z1NR579WNWVA3M43F9TQ91WE.png",
      "why": "Runs SOC 2 and HIPAA vendor attestation."
    },
    {
      "name": "Noah Williams",
      "title": "Director, Customer Success Operations",
      "score": 76,
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/6M7Y30K66K58PXR1XET703Q4KN.png",
      "why": "Owns the operating model for enterprise customer expansion."
    },
    {
      "name": "Ines de Boer",
      "title": "VP, Legal Operations",
      "score": 73,
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/18AN7C6B396A3V1F8PSFA13EMF.png",
      "why": "Coordinates legal review across the global software portfolio."
    }
  ],
  "relationships": [
    {
      "name": "David Gruber",
      "title": "Director, Channel Sales",
      "location": "United States",
      "photo": "../assets/avatars/chris-dalton.png",
      "strength": "Strong",
      "paths": "3 paths",
      "via": "Ben Grant",
      "viaPhotos": [
        "../assets/avatars/sam-whitfield.png",
        "../assets/avatars/alan-prescott.png"
      ],
      "department": "Sales",
      "seniority": "Director",
      "champion": true,
      "former": true
    },
    {
      "name": "James Simonetti",
      "title": "Director, Security Operations",
      "location": "United States",
      "photo": "../assets/avatars/ryan-mitchell.png",
      "strength": "Strong",
      "paths": "2 paths",
      "via": "Priyanka Dhanawade",
      "viaPhotos": [
        "../assets/avatars/priya-sharma.png",
        "../assets/avatars/sofia-duarte.png"
      ],
      "department": "Security",
      "seniority": "Director",
      "champion": true,
      "former": true
    },
    {
      "name": "Weston Fillman",
      "title": "Head of People Operations",
      "location": "United States",
      "photo": "../assets/avatars/mark-sullivan.png",
      "strength": "Medium",
      "paths": "2 paths",
      "via": "Priyanka Dhanawade",
      "viaPhotos": [
        "../assets/avatars/priya-sharma.png",
        "../assets/avatars/alan-prescott.png"
      ],
      "department": "People",
      "seniority": "Head",
      "champion": false,
      "former": true
    },
    {
      "name": "Clara Bianchi",
      "title": "Director, Field Marketing EMEA",
      "location": "Italy",
      "photo": "../assets/avatars/claire-donovan.png",
      "strength": "No path",
      "paths": "",
      "via": "",
      "viaPhotos": [],
      "department": "Marketing",
      "seniority": "Director",
      "champion": false,
      "former": false
    },
    {
      "name": "Lena Mertens",
      "title": "Head of Commercial Excellence",
      "location": "Netherlands",
      "photo": "../assets/avatars/meera-krishnan.png",
      "strength": "Strong",
      "paths": "1 path",
      "via": "Satya Nadella",
      "viaPhotos": [
        "../assets/avatars/sofia-duarte.png"
      ],
      "department": "Sales",
      "seniority": "Head",
      "champion": true,
      "former": true
    },
    {
      "name": "Hiro Kanda",
      "title": "Regional Director, APAC Sales",
      "location": "Singapore",
      "photo": "../assets/avatars/marco-ferrari.png",
      "strength": "Medium",
      "paths": "1 path",
      "via": "Ben Grant",
      "viaPhotos": [
        "../assets/avatars/sam-whitfield.png"
      ],
      "department": "Sales",
      "seniority": "Director",
      "champion": false,
      "former": true
    },
    {
      "name": "Eva Jansen",
      "title": "VP Commercial Strategy",
      "location": "Netherlands",
      "photo": "../assets/avatars/aria-novak.png",
      "strength": "Strong",
      "paths": "1 path",
      "via": "Ben Grant",
      "viaPhotos": [
        "../assets/avatars/alan-prescott.png",
        "../assets/avatars/sofia-duarte.png"
      ],
      "department": "Sales",
      "seniority": "VP",
      "champion": true,
      "former": true
    },
    {
      "name": "Omar Haddad",
      "title": "Director, Enterprise Sales",
      "location": "United States",
      "photo": "../assets/avatars/alan-prescott.png",
      "strength": "Medium",
      "paths": "2 paths",
      "via": "Priyanka Dhanawade",
      "viaPhotos": [
        "../assets/avatars/sofia-duarte.png",
        "../assets/avatars/sam-whitfield.png"
      ],
      "department": "Security",
      "seniority": "Director",
      "champion": false,
      "former": true
    },
    {
      "name": "Sophie Dubois",
      "title": "Head of Revenue Enablement",
      "location": "France",
      "photo": "../assets/avatars/sofia-duarte.png",
      "strength": "Medium",
      "paths": "3 paths",
      "via": "Trisha Matarazzo Gwin",
      "viaPhotos": [
        "../assets/avatars/sam-whitfield.png",
        "../assets/avatars/meera-krishnan.png"
      ],
      "department": "People",
      "seniority": "Head",
      "champion": false,
      "former": true
    },
    {
      "name": "Daniel Weber",
      "title": "Director, Partner Operations",
      "location": "Germany",
      "photo": "../assets/avatars/sam-whitfield.png",
      "strength": "Strong",
      "paths": "4 paths",
      "via": "Ben Grant",
      "viaPhotos": [
        "../assets/avatars/meera-krishnan.png",
        "../assets/avatars/tom-fletcher.png"
      ],
      "department": "Marketing",
      "seniority": "Director",
      "champion": true,
      "former": false
    },
    {
      "name": "Aisha Khan",
      "title": "VP Customer Growth",
      "location": "United Kingdom",
      "photo": "../assets/avatars/meera-krishnan.png",
      "strength": "Medium",
      "paths": "1 path",
      "via": "Priyanka Dhanawade",
      "viaPhotos": [
        "../assets/avatars/tom-fletcher.png",
        "../assets/avatars/aria-novak.png"
      ],
      "department": "Sales",
      "seniority": "VP",
      "champion": false,
      "former": true
    },
    {
      "name": "Thomas Berg",
      "title": "Director, Sales Excellence",
      "location": "Sweden",
      "photo": "../assets/avatars/tom-fletcher.png",
      "strength": "Medium",
      "paths": "2 paths",
      "via": "Trisha Matarazzo Gwin",
      "viaPhotos": [
        "../assets/avatars/aria-novak.png",
        "../assets/avatars/alan-prescott.png"
      ],
      "department": "Security",
      "seniority": "Director",
      "champion": false,
      "former": true
    },
    {
      "name": "Noor de Vries",
      "title": "Head of Strategic Accounts",
      "location": "Netherlands",
      "photo": "../assets/avatars/aria-novak.png",
      "strength": "No path",
      "paths": "",
      "via": "",
      "viaPhotos": [],
      "department": "People",
      "seniority": "Head",
      "champion": true,
      "former": true
    },
    {
      "name": "Luca Romano",
      "title": "Director, Field Operations",
      "location": "Italy",
      "photo": "../assets/avatars/alan-prescott.png",
      "strength": "Medium",
      "paths": "4 paths",
      "via": "Priyanka Dhanawade",
      "viaPhotos": [
        "../assets/avatars/sofia-duarte.png",
        "../assets/avatars/sam-whitfield.png"
      ],
      "department": "Marketing",
      "seniority": "Director",
      "champion": false,
      "former": false
    },
    {
      "name": "Maya Patel",
      "title": "VP Revenue Programs",
      "location": "United States",
      "photo": "../assets/avatars/sofia-duarte.png",
      "strength": "Medium",
      "paths": "1 path",
      "via": "Trisha Matarazzo Gwin",
      "viaPhotos": [
        "../assets/avatars/sam-whitfield.png",
        "../assets/avatars/meera-krishnan.png"
      ],
      "department": "Sales",
      "seniority": "VP",
      "champion": false,
      "former": true
    },
    {
      "name": "Felix Schneider",
      "title": "Director, Security Strategy",
      "location": "Germany",
      "photo": "../assets/avatars/sam-whitfield.png",
      "strength": "Strong",
      "paths": "2 paths",
      "via": "Ben Grant",
      "viaPhotos": [
        "../assets/avatars/meera-krishnan.png",
        "../assets/avatars/tom-fletcher.png"
      ],
      "department": "Security",
      "seniority": "Director",
      "champion": true,
      "former": true
    },
    {
      "name": "Anne Larsen",
      "title": "Head of People Analytics",
      "location": "Denmark",
      "photo": "../assets/avatars/meera-krishnan.png",
      "strength": "Medium",
      "paths": "3 paths",
      "via": "Priyanka Dhanawade",
      "viaPhotos": [
        "../assets/avatars/tom-fletcher.png",
        "../assets/avatars/aria-novak.png"
      ],
      "department": "People",
      "seniority": "Head",
      "champion": false,
      "former": true
    },
    {
      "name": "Ibrahim Diallo",
      "title": "Director, Commercial Systems",
      "location": "France",
      "photo": "../assets/avatars/tom-fletcher.png",
      "strength": "Medium",
      "paths": "4 paths",
      "via": "Trisha Matarazzo Gwin",
      "viaPhotos": [
        "../assets/avatars/aria-novak.png",
        "../assets/avatars/alan-prescott.png"
      ],
      "department": "Marketing",
      "seniority": "Director",
      "champion": false,
      "former": false
    },
    {
      "name": "Helena Costa",
      "title": "VP Enterprise Marketing",
      "location": "Portugal",
      "photo": "../assets/avatars/aria-novak.png",
      "strength": "Strong",
      "paths": "1 path",
      "via": "Ben Grant",
      "viaPhotos": [
        "../assets/avatars/alan-prescott.png",
        "../assets/avatars/sofia-duarte.png"
      ],
      "department": "Sales",
      "seniority": "VP",
      "champion": true,
      "former": true
    },
    {
      "name": "Jonas Mueller",
      "title": "Director, Revenue Operations",
      "location": "Germany",
      "photo": "../assets/avatars/alan-prescott.png",
      "strength": "No path",
      "paths": "",
      "via": "",
      "viaPhotos": [],
      "department": "Security",
      "seniority": "Director",
      "champion": false,
      "former": true
    },
    {
      "name": "Rina Sato",
      "title": "Head of APAC Partnerships",
      "location": "Japan",
      "photo": "../assets/avatars/sofia-duarte.png",
      "strength": "Medium",
      "paths": "3 paths",
      "via": "Trisha Matarazzo Gwin",
      "viaPhotos": [
        "../assets/avatars/sam-whitfield.png",
        "../assets/avatars/meera-krishnan.png"
      ],
      "department": "People",
      "seniority": "Head",
      "champion": false,
      "former": true
    },
    {
      "name": "Samuel Brooks",
      "title": "Director, Public Sector Sales",
      "location": "United States",
      "photo": "../assets/avatars/sam-whitfield.png",
      "strength": "Strong",
      "paths": "4 paths",
      "via": "Ben Grant",
      "viaPhotos": [
        "../assets/avatars/meera-krishnan.png",
        "../assets/avatars/tom-fletcher.png"
      ],
      "department": "Marketing",
      "seniority": "Director",
      "champion": true,
      "former": false
    },
    {
      "name": "Elise Martin",
      "title": "VP Field Marketing",
      "location": "France",
      "photo": "../assets/avatars/meera-krishnan.png",
      "strength": "Medium",
      "paths": "1 path",
      "via": "Priyanka Dhanawade",
      "viaPhotos": [
        "../assets/avatars/tom-fletcher.png",
        "../assets/avatars/aria-novak.png"
      ],
      "department": "Sales",
      "seniority": "VP",
      "champion": false,
      "former": true
    },
    {
      "name": "Nikhil Rao",
      "title": "Director, GTM Systems",
      "location": "India",
      "photo": "../assets/avatars/tom-fletcher.png",
      "strength": "Medium",
      "paths": "2 paths",
      "via": "Trisha Matarazzo Gwin",
      "viaPhotos": [
        "../assets/avatars/aria-novak.png",
        "../assets/avatars/alan-prescott.png"
      ],
      "department": "Security",
      "seniority": "Director",
      "champion": false,
      "former": true
    },
    {
      "name": "Camila Torres",
      "title": "Head of Customer Expansion",
      "location": "Spain",
      "photo": "../assets/avatars/aria-novak.png",
      "strength": "Strong",
      "paths": "3 paths",
      "via": "Ben Grant",
      "viaPhotos": [
        "../assets/avatars/alan-prescott.png",
        "../assets/avatars/sofia-duarte.png"
      ],
      "department": "People",
      "seniority": "Head",
      "champion": true,
      "former": true
    },
    {
      "name": "Peter Novak",
      "title": "Director, Channel Strategy",
      "location": "Czech Republic",
      "photo": "../assets/avatars/alan-prescott.png",
      "strength": "Medium",
      "paths": "4 paths",
      "via": "Priyanka Dhanawade",
      "viaPhotos": [
        "../assets/avatars/sofia-duarte.png",
        "../assets/avatars/sam-whitfield.png"
      ],
      "department": "Marketing",
      "seniority": "Director",
      "champion": false,
      "former": false
    },
    {
      "name": "Zahra Ali",
      "title": "VP Sales Transformation",
      "location": "United Kingdom",
      "photo": "../assets/avatars/sofia-duarte.png",
      "strength": "No path",
      "paths": "",
      "via": "",
      "viaPhotos": [],
      "department": "Sales",
      "seniority": "VP",
      "champion": false,
      "former": true
    },
    {
      "name": "Ben Foster",
      "title": "Director, Commercial Excellence",
      "location": "United States",
      "photo": "../assets/avatars/sam-whitfield.png",
      "strength": "Strong",
      "paths": "2 paths",
      "via": "Ben Grant",
      "viaPhotos": [
        "../assets/avatars/meera-krishnan.png",
        "../assets/avatars/tom-fletcher.png"
      ],
      "department": "Security",
      "seniority": "Director",
      "champion": true,
      "former": true
    },
    {
      "name": "Ingrid Nilsen",
      "title": "Head of Strategic Alliances",
      "location": "Norway",
      "photo": "../assets/avatars/meera-krishnan.png",
      "strength": "Medium",
      "paths": "3 paths",
      "via": "Priyanka Dhanawade",
      "viaPhotos": [
        "../assets/avatars/tom-fletcher.png",
        "../assets/avatars/aria-novak.png"
      ],
      "department": "People",
      "seniority": "Head",
      "champion": false,
      "former": true
    },
    {
      "name": "Matteo Ricci",
      "title": "Director, Enterprise Growth",
      "location": "Italy",
      "photo": "../assets/avatars/tom-fletcher.png",
      "strength": "Medium",
      "paths": "4 paths",
      "via": "Trisha Matarazzo Gwin",
      "viaPhotos": [
        "../assets/avatars/aria-novak.png",
        "../assets/avatars/alan-prescott.png"
      ],
      "department": "Marketing",
      "seniority": "Director",
      "champion": false,
      "former": false
    }
  ],
  "leadership": [
    {
      "name": "Manish Sharma",
      "title": "Chief Revenue Officer",
      "dept": "Global Sales",
      "move": "Promoted from EVP Growth Markets",
      "date": "Jan 2024",
      "photo": "../assets/avatars/arun-nair.png"
    },
    {
      "name": "Priya Raman",
      "title": "Sr. Director, GTM Engineering CoE",
      "dept": "RevOps / GTM Eng",
      "move": "Hired from Salesforce",
      "date": "Jan 2026",
      "photo": "../assets/avatars/priya-sharma.png"
    },
    {
      "name": "David Okafor",
      "title": "SVP Data & Analytics",
      "dept": "Data & Analytics",
      "move": "Hired from JPMorgan",
      "date": "May 2025",
      "photo": "../assets/avatars/chris-dalton.png"
    },
    {
      "name": "Marcus Chen",
      "title": "VP AI SDR Program",
      "dept": "Sales Excellence",
      "move": "Promoted from Director, Sales Enablement",
      "date": "Sep 2025",
      "photo": "../assets/avatars/mark-sullivan.png"
    },
    {
      "name": "Aminata Ndiaye",
      "title": "Director, GTM Engineering",
      "dept": "RevOps / GTM Eng",
      "move": "Promoted from Manager, Sales Systems",
      "date": "Mar 2025",
      "photo": "../assets/avatars/sofia-duarte.png"
    },
    {
      "name": "Joris Veldhuis",
      "title": "VP Procurement, Digital",
      "dept": "Procurement",
      "move": "Hired from ASML",
      "date": "Nov 2025",
      "photo": "../assets/avatars/tom-fletcher.png"
    }
  ],
  "colleagues": [
    [
      "Ben Grant",
      "Former Philips sales leader",
      "../assets/avatars/sam-whitfield.png"
    ],
    [
      "Priyanka Dhanawade",
      "Former security operations lead",
      "../assets/avatars/priya-sharma.png"
    ],
    [
      "Satya Nadella",
      "Executive connection",
      "../assets/avatars/sofia-duarte.png"
    ],
    [
      "Trisha Matarazzo Gwin",
      "Former commercial operations peer",
      "../assets/avatars/meera-krishnan.png"
    ],
    [
      "Robert Kovach",
      "Former Siemens and Philips advisor",
      "../assets/avatars/alan-prescott.png"
    ]
  ],
  "departments": [
    "General Mgmt",
    "Sales",
    "Marketing",
    "Revenue Ops",
    "Product",
    "Design",
    "Engineering",
    "Data & AI",
    "IT & Infra",
    "Security",
    "Customer Success",
    "Human Resources"
  ],
  "levels": [
    "C-Suite",
    "VP",
    "Director / Head",
    "Manager",
    "IC",
    "Entry",
    "In Training"
  ],
  "totals": [
    "1.81K",
    "14.85K",
    "2.96K",
    "479",
    "1.93K",
    "530",
    "11.12K",
    "3.21K",
    "13.31K",
    "1.70K",
    "7.27K",
    "1.80K"
  ],
  "matrix": {
    "C-Suite": [
      [
        "89",
        1,
        0,
        3
      ],
      [
        "8",
        0,
        0,
        1
      ],
      [
        "5"
      ],
      [
        "0"
      ],
      [
        "2"
      ],
      [
        "0"
      ],
      [
        "10",
        0,
        0,
        2
      ],
      [
        "5"
      ],
      [
        "22"
      ],
      [
        "16",
        1
      ],
      [
        "1"
      ],
      [
        "2"
      ]
    ],
    "VP": [
      [
        "165"
      ],
      [
        "308",
        2
      ],
      [
        "105"
      ],
      [
        "18"
      ],
      [
        "86"
      ],
      [
        "5"
      ],
      [
        "339"
      ],
      [
        "28"
      ],
      [
        "132"
      ],
      [
        "37"
      ],
      [
        "130"
      ],
      [
        "47",
        2
      ]
    ],
    "Director / Head": [
      [
        "413",
        1
      ],
      [
        "880",
        6
      ],
      [
        "336",
        1
      ],
      [
        "56",
        1
      ],
      [
        "200"
      ],
      [
        "35"
      ],
      [
        "490",
        2
      ],
      [
        "196"
      ],
      [
        "1.12K",
        2
      ],
      [
        "148",
        2
      ],
      [
        "185",
        1
      ],
      [
        "186",
        1
      ]
    ],
    "Manager": [
      [
        "631",
        4
      ],
      [
        "2.62K",
        13,
        6,
        4
      ],
      [
        "871",
        6
      ],
      [
        "204",
        2
      ],
      [
        "294"
      ],
      [
        "36"
      ],
      [
        "948",
        2
      ],
      [
        "146"
      ],
      [
        "2.11K",
        4
      ],
      [
        "154"
      ],
      [
        "1.40K",
        2
      ],
      [
        "670"
      ]
    ],
    "IC": [
      [
        "382",
        5
      ],
      [
        "10.29K",
        208,
        261
      ],
      [
        "1.43K",
        8
      ],
      [
        "183",
        1
      ],
      [
        "1.32K",
        4
      ],
      [
        "443",
        6
      ],
      [
        "9.19K",
        38
      ],
      [
        "2.76K"
      ],
      [
        "9.74K",
        25
      ],
      [
        "1.31K",
        16
      ],
      [
        "5.08K",
        26
      ],
      [
        "856",
        6
      ]
    ],
    "Entry": [
      [
        "33"
      ],
      [
        "426",
        7,
        3
      ],
      [
        "36",
        0,
        3
      ],
      [
        "12"
      ],
      [
        "12",
        0,
        2
      ],
      [
        "6"
      ],
      [
        "45",
        1
      ],
      [
        "15"
      ],
      [
        "80"
      ],
      [
        "7"
      ],
      [
        "293"
      ],
      [
        "26"
      ]
    ],
    "In Training": [
      [
        "7"
      ],
      [
        "18",
        1
      ],
      [
        "10",
        3
      ],
      [
        "1"
      ],
      [
        "1"
      ],
      [
        "1"
      ],
      [
        "42",
        22
      ],
      [
        "38"
      ],
      [
        "15",
        6
      ],
      [
        "8",
        2
      ],
      [
        "14"
      ],
      [
        "10"
      ]
    ]
  },
  "orgPeople": [
    {
      "name": "Wes Anderson",
      "title": "President, Public Sector",
      "tenure": "1 yr 7 mo",
      "location": "Reston, Virginia, US",
      "country": "United States",
      "paths": 23,
      "pathCopy": "Via Trisha Matarazzo Gwin, Robert Kovach and Mathias Grobet",
      "photo": "../assets/avatars/alan-prescott.png",
      "role": "Economic Buyer",
      "score": 93,
      "sen": "C-Suite",
      "dept": "General Mgmt",
      "email": "—",
      "phone": "—",
      "activity": "Not contacted",
      "segment": "Enterprise",
      "tags": []
    },
    {
      "name": "Larry Esposito",
      "title": "CEO, Leisure Studies",
      "tenure": "5 yr 8 mo",
      "location": "New York, New York, US",
      "country": "United States",
      "paths": 2,
      "pathCopy": "Via Holli Kearns and Sima Dutt",
      "photo": "../assets/avatars/sam-whitfield.png",
      "role": "Decision Maker",
      "score": 90,
      "sen": "C-Suite",
      "dept": "General Mgmt",
      "email": "—",
      "phone": "—",
      "activity": "Not contacted",
      "segment": "Enterprise",
      "tags": []
    },
    {
      "name": "Joe York",
      "title": "President, Florida & Gulf States",
      "tenure": "3 yr 8 mo",
      "location": "Ponte Vedra Beach, Florida, US",
      "country": "United States",
      "paths": 9,
      "pathCopy": "Via Joana King, Pramod Krishna and Will Shurtz",
      "photo": "../assets/avatars/mark-sullivan.png",
      "role": "Champion",
      "score": 88,
      "sen": "C-Suite",
      "dept": "General Mgmt",
      "email": "—",
      "phone": "—",
      "activity": "Not contacted",
      "segment": "Enterprise",
      "tags": []
    },
    {
      "name": "Marta Ribeiro",
      "title": "Chief Medical Officer",
      "tenure": "2 yr 3 mo",
      "location": "Amsterdam, Netherlands",
      "country": "Netherlands",
      "paths": 6,
      "pathCopy": "Via Daniel Ek and Nora Lindqvist",
      "photo": "../assets/avatars/meera-krishnan.png",
      "role": "Technical Buyer",
      "score": 86,
      "sen": "C-Suite",
      "dept": "General Mgmt",
      "email": "—",
      "phone": "—",
      "activity": "Not contacted",
      "segment": "Enterprise",
      "tags": []
    },
    {
      "name": "Kenji Hoshino",
      "title": "President, APAC Health Systems",
      "tenure": "4 yr 1 mo",
      "location": "Tokyo, Japan",
      "country": "Japan",
      "paths": 4,
      "pathCopy": "Via David Ng and Priya Chandran",
      "photo": "../assets/avatars/marco-ferrari.png",
      "role": "Influencer",
      "score": 84,
      "sen": "C-Suite",
      "dept": "General Mgmt",
      "email": "—",
      "phone": "—",
      "activity": "Not contacted",
      "segment": "Enterprise",
      "tags": []
    },
    {
      "name": "Amara Bello",
      "title": "Chief Transformation Officer",
      "tenure": "11 mo",
      "location": "London, United Kingdom",
      "country": "United Kingdom",
      "paths": 12,
      "pathCopy": "Via Anna Keller and Rahul Shetty",
      "photo": "../assets/avatars/priya-sharma.png",
      "role": "Champion",
      "score": 91,
      "sen": "C-Suite",
      "dept": "General Mgmt",
      "email": "—",
      "phone": "—",
      "activity": "Not contacted",
      "segment": "Enterprise",
      "tags": []
    },
    {
      "name": "Anita Rao",
      "title": "VP RevOps",
      "role": "Economic Buyer",
      "score": 94,
      "email": "anita.r@philips.com",
      "phone": "+1 415-555-0142",
      "activity": "4m ago",
      "segment": "Pricing-intent",
      "tags": [
        "Champion",
        "Priority"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/09CTKV8NC28C0037QZ1H6XNYRR.png",
      "dept": "Revenue Operations",
      "sen": "VP",
      "tenure": "3 yr 2 mo",
      "location": "San Francisco, California, US",
      "country": "United States",
      "paths": 8,
      "pathCopy": "Via Sarah Chen, Ben Grant and Nora Lindqvist"
    },
    {
      "name": "Marcus Lee",
      "title": "Director, Demand Gen",
      "role": "Champion",
      "score": 90,
      "email": "m.lee@philips.com",
      "phone": "+44 20-7946-0958",
      "activity": "2h ago",
      "segment": "ABM Tier 1",
      "tags": [
        "Champion"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/6M7Y30K66K58PXR1XET703Q4KN.png",
      "dept": "Demand Generation",
      "sen": "Director",
      "tenure": "2 yr 6 mo",
      "location": "London, United Kingdom",
      "country": "United Kingdom",
      "paths": 5,
      "pathCopy": "Via Amara Bello and David Ng"
    },
    {
      "name": "Sara Klein",
      "title": "CMO",
      "role": "Decision Maker",
      "score": 86,
      "email": "s.klein@philips.com",
      "phone": "—",
      "activity": "1d ago",
      "segment": "Enterprise",
      "tags": [
        "Decision Maker"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/0Y9M0EZ8J1GHHWCND8AZ5AJK7B.png",
      "dept": "Marketing",
      "sen": "C-Suite",
      "tenure": "4 yr 3 mo",
      "location": "Boston, Massachusetts, US",
      "country": "United States",
      "paths": 11,
      "pathCopy": "Via Wes Anderson, Anna Keller and Rahul Shetty"
    },
    {
      "name": "Aminata Ndiaye",
      "title": "Director, GTM Engineering",
      "role": "User",
      "score": 79,
      "email": "a.ndiaye@philips.com",
      "phone": "—",
      "activity": "2w ago",
      "segment": "—",
      "tags": [],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/1KQGAWCXWGF7D8P55D3RQTHWFJ.png",
      "dept": "GTM Engineering",
      "sen": "Director",
      "tenure": "1 yr 9 mo",
      "location": "Amsterdam, Netherlands",
      "country": "Netherlands",
      "paths": 7,
      "pathCopy": "Via Priya Chandran and Marije van Dijk"
    },
    {
      "name": "David Okafor",
      "title": "SVP Data & Analytics",
      "role": "Technical Buyer",
      "score": 88,
      "email": "d.okafor@philips.com",
      "phone": "+31 20-555-0173",
      "activity": "6d ago",
      "segment": "Enterprise",
      "tags": [
        "Priority"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/39Z1NR579WNWVA3M43F9TQ91WE.png",
      "dept": "Data & Analytics",
      "sen": "C-Suite",
      "tenure": "5 yr 1 mo",
      "location": "Amsterdam, Netherlands",
      "country": "Netherlands",
      "paths": 4,
      "pathCopy": "Via Marta Ribeiro and Daniel Ek"
    },
    {
      "name": "Priya Raman",
      "title": "Sr. Director, GTM Engineering CoE",
      "role": "Champion",
      "score": 92,
      "email": "p.raman@philips.com",
      "phone": "+31 20-555-0119",
      "activity": "6d ago",
      "segment": "Pricing-intent",
      "tags": [
        "Champion"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/18AN7C6B396A3V1F8PSFA13EMF.png",
      "dept": "GTM Engineering",
      "sen": "Director",
      "tenure": "2 yr 1 mo",
      "location": "Eindhoven, Netherlands",
      "country": "Netherlands",
      "paths": 9,
      "pathCopy": "Via Aminata Ndiaye, David Ng and Sarah Chen"
    }
  ],
  "coverage": [
    {
      "name": "Anita Rao",
      "title": "VP RevOps",
      "role": "Economic Buyer",
      "score": 94,
      "email": "anita.r@philips.com",
      "phone": "+1 415-555-0142",
      "activity": "4m ago",
      "segment": "Pricing-intent",
      "tags": [
        "Champion",
        "Priority"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/09CTKV8NC28C0037QZ1H6XNYRR.png",
      "dept": "Revenue Operations",
      "sen": "VP"
    },
    {
      "name": "Marcus Lee",
      "title": "Director, Demand Gen",
      "role": "Champion",
      "score": 90,
      "email": "m.lee@philips.com",
      "phone": "+44 20-7946-0958",
      "activity": "2h ago",
      "segment": "ABM Tier 1",
      "tags": [
        "Champion"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/6M7Y30K66K58PXR1XET703Q4KN.png",
      "dept": "Demand Generation",
      "sen": "Director"
    },
    {
      "name": "Sara Klein",
      "title": "CMO",
      "role": "Decision Maker",
      "score": 86,
      "email": "s.klein@philips.com",
      "phone": "—",
      "activity": "1d ago",
      "segment": "Enterprise",
      "tags": [
        "Decision Maker"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/0Y9M0EZ8J1GHHWCND8AZ5AJK7B.png",
      "dept": "Marketing",
      "sen": "C-Suite"
    },
    {
      "name": "Aminata Ndiaye",
      "title": "Director, GTM Engineering",
      "role": "User",
      "score": 79,
      "email": "a.ndiaye@philips.com",
      "phone": "—",
      "activity": "2w ago",
      "segment": "—",
      "tags": [],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/1KQGAWCXWGF7D8P55D3RQTHWFJ.png",
      "dept": "GTM Engineering",
      "sen": "Director"
    },
    {
      "name": "David Okafor",
      "title": "SVP Data & Analytics",
      "role": "Technical Buyer",
      "score": 88,
      "email": "d.okafor@philips.com",
      "phone": "+31 20-555-0173",
      "activity": "6d ago",
      "segment": "Enterprise",
      "tags": [
        "Priority"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/39Z1NR579WNWVA3M43F9TQ91WE.png",
      "dept": "Data & Analytics",
      "sen": "C-Suite"
    },
    {
      "name": "Priya Raman",
      "title": "Sr. Director, GTM Engineering CoE",
      "role": "Champion",
      "score": 92,
      "email": "p.raman@philips.com",
      "phone": "+31 20-555-0119",
      "activity": "6d ago",
      "segment": "Pricing-intent",
      "tags": [
        "Champion"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/18AN7C6B396A3V1F8PSFA13EMF.png",
      "dept": "GTM Engineering",
      "sen": "Director"
    },
    {
      "name": "Joris Veldhuis",
      "title": "VP Procurement, Digital",
      "role": "Procurement",
      "score": 71,
      "email": "j.veldhuis@philips.com",
      "phone": "+31 20-555-0188",
      "activity": "3w ago",
      "segment": "—",
      "tags": [
        "Blocker"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/7BFBPMR1W6F4C664J50JZZWW8G.png",
      "dept": "Procurement",
      "sen": "VP"
    },
    {
      "name": "Marcus Chen",
      "title": "VP AI SDR Program",
      "role": "Program Owner",
      "score": 84,
      "email": "m.chen@philips.com",
      "phone": "—",
      "activity": "1mo ago",
      "segment": "ABM Tier 1",
      "tags": [
        "Priority"
      ],
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/6A5NP1Z5PS725G5194TYQ73M33.png",
      "dept": "AI Programs",
      "sen": "VP"
    },
    {
      "name": "Lena Hoffmann",
      "title": "Director, Revenue Platforms",
      "role": "Influencer",
      "score": 89,
      "photo": "https://app.paper.design/file-assets/01M2A5REEXXCV76XGJ9C3YNWYM/1KS1GGWSVC4NS4QR5SRRZW87EA.png",
      "dept": "GTM Engineering",
      "sen": "Director",
      "email": "—",
      "phone": "—",
      "activity": "Not contacted",
      "segment": "—",
      "tags": []
    },
    {
      "name": "Theo Janssen",
      "title": "Director, Commercial Systems",
      "role": "Technical Buyer",
      "score": 87,
      "photo": "../assets/avatars/alan-prescott.png",
      "dept": "GTM Engineering",
      "sen": "Director",
      "email": "—",
      "phone": "—",
      "activity": "Not contacted",
      "segment": "—",
      "tags": []
    },
    {
      "name": "Maya Patel",
      "title": "Director, Growth Operations",
      "role": "Champion",
      "score": 91,
      "photo": "../assets/avatars/meera-krishnan.png",
      "dept": "Demand Generation",
      "sen": "Director",
      "email": "—",
      "phone": "—",
      "activity": "Not contacted",
      "segment": "—",
      "tags": []
    },
    {
      "name": "Jon Bell",
      "title": "Director, Demand Programs",
      "role": "Influencer",
      "score": 83,
      "photo": "../assets/avatars/sam-whitfield.png",
      "dept": "Demand Generation",
      "sen": "Director",
      "email": "—",
      "phone": "—",
      "activity": "Not contacted",
      "segment": "—",
      "tags": []
    }
  ]
};
