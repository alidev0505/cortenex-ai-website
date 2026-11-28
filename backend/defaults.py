"""
Shared default configurations and seed templates for Cortenex AI CMS.
Preserves all existing SEO, Brand Identity, FAQ, and SXO defaults without inventing fake data.
"""

DEFAULT_SEO_SETTINGS = {
    "global": {
        "website_name": "Cortenex AI",
        "default_title": "Cortenex AI — AI Automation, Agents & Custom Software | Karachi, Pakistan",
        "default_description": "Cortenex AI builds production-ready AI automation systems, intelligent AI agents, generative AI, custom software, and responsive websites for businesses worldwide. Based in Karachi, Pakistan. Serving clients globally.",
        "canonical_domain": "https://cortenexai.com",
        "default_og_image": "https://cortenexai.com/og-image.png",
        "twitter_card_type": "summary_large_image",
        "org_name": "Cortenex AI",
        "org_description": "AI automation, AI agents, generative AI, custom software and website development company based in Karachi, Pakistan.",
        "org_logo_url": "https://cortenexai.com/favicon.svg",
        "social_links": [
            "https://www.linkedin.com/company/cortenex-ai/",
            "https://github.com/aicortenex-cell",
            "https://www.instagram.com/cortenexai/",
            "https://www.threads.com/@cortenexai",
            "https://www.pinterest.com/cortenexai/"
        ]
    },
    "pages": {
        "home": {
            "title": "Cortenex AI — AI Automation, Agents & Custom Software | Karachi, Pakistan",
            "description": "Cortenex AI builds production-ready AI automation systems, intelligent AI agents, generative AI, custom software, and responsive websites for businesses worldwide. Based in Karachi, Pakistan. Serving clients globally.",
            "canonical": "/",
            "focus_keyword": "AI automation Karachi",
            "og_title": "Cortenex AI — AI Automation, Agents & Custom Software",
            "og_description": "We design, build and run AI automation, AI agents, generative AI and custom software for companies that need results they can measure. Karachi, Pakistan. Serving clients worldwide.",
            "og_image": "",
            "robots": "index, follow"
        },
        "services": {
            "title": "AI Automation, Agents, Custom Software & Websites — Cortenex AI",
            "description": "Explore Cortenex AI services: AI workflow automation, autonomous task agents, generative AI & RAG, custom software, and responsive web platforms. Fixed sprints and dedicated engineering squads.",
            "canonical": "/services",
            "focus_keyword": "AI automation services software development Karachi",
            "og_title": "AI Automation, Agents, Custom Software & Websites — Cortenex AI",
            "og_description": "Explore Cortenex AI services: AI workflow automation, autonomous task agents, generative AI & RAG, custom software, and responsive web platforms.",
            "og_image": "",
            "robots": "index, follow"
        },
        "work": {
            "title": "Case Studies & Portfolio — AI Automation Projects | Cortenex AI",
            "description": "Explore production case studies from Cortenex AI. Measured results in AI agents, catalog automation, RAG university platforms, clinical scribes, and computer vision systems.",
            "canonical": "/work",
            "focus_keyword": "AI case studies portfolio automation",
            "og_title": "Case Studies & Portfolio — AI Automation Projects | Cortenex AI",
            "og_description": "Explore production case studies from Cortenex AI. Measured results in AI agents, catalog automation, RAG university platforms.",
            "og_image": "",
            "robots": "index, follow"
        },
        "about": {
            "title": "About Cortenex AI — AI Engineering Team | Karachi, Pakistan",
            "description": "Meet the Cortenex AI engineering team. We are senior practitioners building custom AI agents, automated workflows, and enterprise web applications with full client code and IP ownership.",
            "canonical": "/about",
            "focus_keyword": "AI engineering team Pakistan",
            "og_title": "About Cortenex AI — AI Engineering Team | Karachi, Pakistan",
            "og_description": "Meet the Cortenex AI engineering team. Senior practitioners building custom AI agents, automated workflows and web apps.",
            "og_image": "",
            "robots": "index, follow"
        },
        "contact": {
            "title": "Contact Cortenex AI — Start Your AI Automation Project",
            "description": "Get in touch with Cortenex AI. Discuss your AI automation, custom agents, website, or software development project. Receive a technical response from a lead engineer within 24 hours.",
            "canonical": "/contact",
            "focus_keyword": "hire AI developers Karachi Pakistan",
            "og_title": "Contact Cortenex AI — Start Your AI Automation Project",
            "og_description": "Get in touch with Cortenex AI. Discuss your AI automation, custom agents, website, or software development project.",
            "og_image": "",
            "robots": "index, follow"
        }
    }
}

DEFAULT_GEO_SETTINGS = {
    "entity": {
        "business_name": "Cortenex AI",
        "organization_type": "ProfessionalService",
        "website_url": "https://cortenexai.com",
        "logo_url": "https://cortenexai.com/favicon.svg",
        "business_description": "AI automation, AI agents, generative AI, custom software and website development company based in Karachi, Pakistan. Serving clients globally.",
        "official_email": "hello@cortenexai.com",
        "secondary_email": "cortenexai@gmail.com",
        # Preserved verbatim from Home.js schema (+923292275685) and Contact.js/Footer.js (+92 339 4092291)
        # Flagged for manual admin confirmation rather than guessing.
        "phone": "+923292275685",
        "whatsapp": "+92 339 4092291",
        "phone_mismatch_confirmed": False,
        "phone_mismatch_note": "Home.js JSON-LD lists +923292275685 while Contact.js/Footer.js list WhatsApp +92 339 4092291. Confirm the verified primary number here.",
        "address": {
            "locality": "Karachi",
            "country": "PK",
            "display": "Karachi, Pakistan (Global remote delivery)"
        },
        "services": [
            "AI Workflow Automation",
            "Autonomous AI Agents",
            "Generative AI & RAG Systems",
            "Custom Software Development",
            "Responsive Web Platforms"
        ],
        "industries": [
            "Education",
            "E-Commerce & Retail",
            "Healthcare",
            "Logistics",
            "Real Estate",
            "Finance",
            "Manufacturing"
        ],
        "expertise": [
            "Retrieval-Augmented Generation (RAG)",
            "WhatsApp & CRM Automation",
            "Multi-Agent Orchestration",
            "Computer Vision",
            "Full-Stack React & FastAPI Engineering"
        ],
        "company_facts": [
            "Based in Karachi, Pakistan with global remote delivery",
            "100% custom source code and IP ownership transferred to clients",
            "Human-in-the-loop controls on operational AI workflows"
        ],
        "social_links": [
            "https://www.linkedin.com/company/cortenex-ai/",
            "https://github.com/aicortenex-cell",
            "https://www.instagram.com/cortenexai/",
            "https://www.threads.com/@cortenexai",
            "https://www.pinterest.com/cortenexai/"
        ]
    },
    "llms_txt": {
        "auto_generate": True,
        "custom_content": ""
    },
    "crawlers": {
        "GPTBot": "allow",
        "OAI-SearchBot": "allow",
        "ClaudeBot": "allow",
        "PerplexityBot": "allow",
        "Google-Extended": "allow"
    }
}

DEFAULT_AEO_FAQS = [
    {
        "id": "faq-1",
        "question": "What kind of business processes can Cortenex AI automate?",
        "direct_answer": "We automate repetitive, high-friction operational workflows—such as invoice and document processing, customer triage, WhatsApp & CRM lead management, multi-platform catalog listings, and data reconciliation. We design human-in-the-loop controls so your team steps in only where human judgment is needed.",
        "detailed_answer": "",
        "slug": "business-processes-cortenex-ai-automate",
        "category": "AI Automation",
        "service_id": "ai-automation",
        "page_slug": "services",
        "target_question": "What business processes can AI automate?",
        "search_intent": "commercial",
        "internal_links": ["/services", "/work"],
        "status": "published",
        "display_order": 1
    },
    {
        "id": "faq-2",
        "question": "Can your automations integrate with our existing CRM, ERP, and internal tools?",
        "direct_answer": "Yes. We build custom, secure API bridges that plug straight into your existing software—including Salesforce, HubSpot, SAP, NetSuite, WhatsApp Cloud, Slack, and internal legacy databases—meaning you don't need to rebuild your workflow from scratch.",
        "detailed_answer": "",
        "slug": "integrate-existing-crm-erp-internal-tools",
        "category": "Business Automation",
        "service_id": "ai-automation",
        "page_slug": "services",
        "target_question": "Can AI automation integrate with Salesforce, HubSpot, or SAP?",
        "search_intent": "commercial",
        "internal_links": ["/services", "/contact"],
        "status": "published",
        "display_order": 2
    },
    {
        "id": "faq-3",
        "question": "Do you build complete software products or just the AI layer?",
        "direct_answer": "We engineer complete, production-grade software applications from end to end. Our squads handle product architecture, modern UI/UX design, resilient backend services, scalable databases, and cloud infrastructure, delivering a ready-to-use product rather than an isolated model.",
        "detailed_answer": "",
        "slug": "complete-software-products-or-ai-layer",
        "category": "General",
        "service_id": "custom-software",
        "page_slug": "services",
        "target_question": "Does Cortenex AI build full-stack custom software?",
        "search_intent": "commercial",
        "internal_links": ["/services", "/work"],
        "status": "published",
        "display_order": 3
    },
    {
        "id": "faq-4",
        "question": "Can you design and develop high-performance, responsive websites and web apps?",
        "direct_answer": "Yes. We build custom, responsive web platforms and client portals tailored for speed, SEO, and seamless usability across mobile, tablet, and desktop. We use modern stacks like React, Next.js, and Tailwind CSS with enterprise-grade security and analytics built in.",
        "detailed_answer": "",
        "slug": "high-performance-responsive-websites-web-apps",
        "category": "General",
        "service_id": "web-platforms",
        "page_slug": "services",
        "target_question": "Do you build custom SEO-friendly React and Next.js websites?",
        "search_intent": "commercial",
        "internal_links": ["/services", "/contact"],
        "status": "published",
        "display_order": 4
    },
    {
        "id": "faq-5",
        "question": "Who owns the custom code, designs, and intellectual property?",
        "direct_answer": "You do. 100% of all custom source code, design files, trained pipelines, database schemas, and documentation are transferred to your company repository and cloud accounts. There is zero vendor lock-in.",
        "detailed_answer": "",
        "slug": "who-owns-custom-code-and-ip",
        "category": "Pricing",
        "service_id": "",
        "page_slug": "services",
        "target_question": "Do clients own the source code and IP for custom AI projects?",
        "search_intent": "transactional",
        "internal_links": ["/about", "/contact"],
        "status": "published",
        "display_order": 5
    },
    {
        "id": "faq-6",
        "question": "What support and maintenance do you provide after launch?",
        "direct_answer": "We offer ongoing support packages covering uptime monitoring, cloud cost optimization, feature iterations, and bug fixes—or conduct a structured handover with documentation if your internal engineers prefer to maintain the system.",
        "detailed_answer": "",
        "slug": "post-launch-support-and-maintenance",
        "category": "General",
        "service_id": "",
        "page_slug": "services",
        "target_question": "What post-launch support do you offer?",
        "search_intent": "commercial",
        "internal_links": ["/services", "/contact"],
        "status": "published",
        "display_order": 6
    }
]

DEFAULT_SXO_CHECKLIST = [
    {"id": "ux-mobile", "label": "Mobile responsiveness verified across 360px–430px viewports", "category": "Mobile", "completed": False, "notes": ""},
    {"id": "ux-nav", "label": "Primary navigation & footer links tested with zero dead ends", "category": "Navigation", "completed": False, "notes": ""},
    {"id": "ux-cta", "label": "Above-the-fold CTA visibility verified on desktop and mobile", "category": "CRO/UX", "completed": False, "notes": ""},
    {"id": "ux-readability", "label": "Content readability & scannable heading hierarchy verified", "category": "Content", "completed": False, "notes": ""},
    {"id": "ux-form", "label": "Contact form usability, validation & error states tested", "category": "Forms", "completed": False, "notes": ""},
    {"id": "ux-tap", "label": "Mobile tap targets >= 44x44px with adequate spacing", "category": "Mobile", "completed": False, "notes": ""},
    {"id": "ux-a11y", "label": "Keyboard navigation & visible focus states verified", "category": "Accessibility", "completed": False, "notes": ""},
    {"id": "ux-contrast", "label": "Text-to-background color contrast meets WCAG AA", "category": "Accessibility", "completed": False, "notes": ""},
    {"id": "ux-speed", "label": "Loading speed & Core Web Vitals checked via PageSpeed Insights", "category": "Performance", "completed": False, "notes": ""},
    {"id": "ux-fold", "label": "Above-the-fold value proposition clarity confirmed", "category": "Clarity", "completed": False, "notes": ""}
]

