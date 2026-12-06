export const profile = {
  name: 'Nitesh Singh',
  role: 'AI & Machine Learning | Data Analytics',
  tagline:
    'Computer Science undergraduate with hands-on experience in machine learning, data analytics, and AI applications. Interested in building reliable intelligent systems through practical experimentation, model evaluation, and applied research.',
  location: 'Gurugram, India',
  email: 'niteshsinghsrajput1205@gmail.com',
  resumeUrl: '/Nitesh_Singh.pdf',
  socials: {
    github: 'https://github.com/NiteshSingh3228',
    linkedin: 'https://www.linkedin.com/in/nitesh-singh-25a8b2321',
    instagram: 'https://www.instagram.com/nitesh_shekhawat10/',
    upwork: 'https://www.upwork.com/freelancers/~01a0bbc01aed09f1ec?mp_source=share'
  },
}

export const about = {
  intro:
    'I am a third-year Computer Science undergraduate at The NorthCap University (CGPA: 8.09/10), interested in artificial intelligence, machine learning, and data analytics.',
  detail:
    'My work includes earthquake damage prediction, road-defect analysis and reinforcement learning for traffic optimization. I focus on applying algorithms to practical problems and evaluating their performance and limitations.',
  stats: [
    { label: 'Featured Projects', value: '4' },
    { label: 'Earthquake Training Records', value: '260k+' },
    { label: 'CGPA', value: '8.09/10' },
  ],
}

export type SkillGroup = {
  category: string
  accent: 'cyan' | 'magenta' | 'violet' | 'gold'
  skills: string[]
}

export const skillGroups: SkillGroup[] = [
  {
    category: 'Programming Languages',
    accent: 'cyan',
    skills: [
      'Python',
      'Java',
      'C (Basic)',
      'SQL',
    ],
  },
  {
    category: 'Artificial Intelligence & Machine Learning',
    accent: 'magenta',
    skills: [
      'Scikit-learn',
      'Supervised Learning',
      'Unsupervised Learning',
      'Reinforcement Learning',
    ],
  },
  {
    category: 'Data Science & Analytics',
    accent: 'violet',
    skills: [
      'NumPy',
      'Pandas',
      'Exploratory Data Analysis (EDA)',
      'Data Cleaning',
      'Data Preprocessing',
    ],
  },
  {
    category: 'Data Visualization & Business Intelligence',
    accent: 'gold',
    skills: [
      'Matplotlib',
      'Seaborn',
      'Power BI',
      'Microsoft Excel',
    ],
  },
  {
    category: 'Web & Application Development',
    accent: 'violet',
    skills: [
      'HTML',
      'FastAPI',
    ],
  },
  {
    category: 'Databases',
    accent: 'cyan',
    skills: [
      'MySQL',
      'MongoDB (Basic)',
    ],
  },
  {
    category: 'Developer Tools & MLOps Fundamentals',
    accent: 'magenta',
    skills: [
      'Git',
      'GitHub',
      'Docker',
      'GitHub Actions',
      'CI/CD',
      'Jupyter Notebook',
      'Google Colab',
      'Vercel',
      'Linux',
    ],
  },
  {
    category: 'Core Computer Science',
    accent: 'gold',
    skills: [
      'Data Structures & Algorithms',
      'Object-Oriented Programming',
      'Operating Systems',
      'Computer Networks',
      'Database Management Systems',
      'Software Engineering (Basic)',
      'Probability & Statistics',
    ],
  },
]

export type Project = {
  title: string
  category: string
  description: string
  tags: string[]
  accent: 'cyan' | 'magenta' | 'violet' | 'gold'
  link?: string
  demoLink?: string
}

export const projects: Project[] = [
  {
    title: 'Seismic Guard V1',
    category: 'Machine Learning',
    description:
      'AI-powered earthquake damage prediction system that analyzes building structure, materials, location, and seismic factors to classify damage risk (Low, Moderate, High). Trained on 260k+ Nepal earthquake records. Achieved 83.4% F1-score.',
    tags: ['Python', 'Jupyter Notebook', 'Machine Learning', 'Random Forest'],
    accent: 'cyan',
    link: 'https://github.com/NiteshSingh3228/Earthquake_Damage_Prediction_System',
    demoLink: 'https://earthquake-damage-prediction-system.vercel.app/',
  },
  {
    title: 'CalRoad IQ',
    category: 'Machine Learning',
    description: 'AI-powered road-defect detection system classifying potholes, cracks, and waterlogging using computer vision and GeoCLIP, with RQI analysis modeling.',
    tags: ['Python', 'AI', 'Computer Vision ', 'GeoCLIP', 'Machine Learning', 'API'],
    accent: 'gold',
    link: 'https://github.com/NiteshSingh3228/CalRoad-IQ',
    demoLink: 'https://calroad-iq-wavrbrgrcrumegmhy7ziyg.streamlit.app/',
  },
  {
    title: 'Smart Traffic Signal Optimization',
    category: 'Reinforcement Learning',
    description:
      'Developed and evaluated Q-Learning and DQN approaches for adaptive traffic signal control using SUMO. Integrated experimental results showed average waiting time decreasing from 12.03 s to 11.57 s and average queue length from 2.36 to 2.26 in simulation.',
    tags: ['Python', 'Reinforcement Learning', 'Q-Learning', 'DQN', 'SUMO'],
    accent: 'violet',
    link: 'https://github.com/NiteshSingh3228/Smart_Traffic_Signal_Optimization_Using_Reinforcement_Learning.git',
  },
  {
    title: 'Supermarket Billing System',
    category: 'Desktop App',
    description:
      'A Java-based supermarket billing system with product management, cart functionality, and automated receipt generation, demonstrating core OOP and system design principles.',
    tags: ['Java', 'OOP', 'Desktop App'],
    accent: 'violet',
    link: 'https://github.com/NiteshSingh3228/SupermarketBillingSystem',
  },
]

export type Experience = {
  role: string
  company: string
  period: string
  description: string
  tags: string[]
  certificate?: string
  project?: string
  offerLetter?: string
}

export const experiences: Experience[] = [
  {
    role: 'Machine Learning Intern',
    company: 'Prodigy InfoTech',
    period: 'Jul 2026',
    description:
      'Working on real-world ML projects, building practical skills, and contributing meaningfully to the team. Focus on developing models and applications in a practical environment.',
    tags: ['Machine Learning', 'Python'],
    certificate: '/Certificate.pdf',
    project: 'https://github.com/NiteshSingh3228',
    offerLetter: '/offer-letter-prodigy.pdf'
  },


  {
    role: 'Data Analytics Intern',
    company: '3Skill | Remote',
    period: 'Jun 2026 — Aug 2026',
    description:
      'Performing data cleaning, EDA, and building interactive Power BI dashboards. Applying data transformation and outlier detection across end-to-end analytics workflows.',
    tags: ['Python', 'Excel', 'Power BI', 'Tableau'],
    certificate: '/Certificate_INTERN261809_Nitesh Singh.pdf',
    project: 'https://drive.google.com/drive/folders/1iSLtnavuUZZAGTJWKhj4QV6cJ3ZSCmNe',
    offerLetter: '/offer-letter-3skill.pdf'
  },
  {
    role: 'Campus Ambassador',
    company: 'E-Cell, IIT Bombay',
    period: 'Jul 2026 — Present',
    description:
      'Selected to promote entrepreneurship and innovation on campus, supporting E-Cell initiatives and outreach within the startup ecosystem.',
    tags: ['Leadership', 'Outreach'],
    offerLetter: '/Nitesh Singh_offer_letter.png'
  },
]


export type Education = {
  degree: string
  school: string
  period: string
  detail: string
}

export const education: Education[] = [
  {
    degree: 'B.Tech in Computer Science Engineering',
    school: 'The NorthCap University, Gurugram',
    period: 'Jul 2024 — Jun 2028 (Expected)',
    detail: 'CGPA: 8.09/10. Third-year undergraduate with coursework in AI, Machine Learning, Reinforcement Learning, Data Structures, Operating Systems, and Database Management Systems.',
  },
  {
    degree: 'Senior Secondary (Science PCM)',
    school: 'MLP International School, Haryana',
    period: '2021 — 2023',
    detail: 'CBSE Board. 12th: 79.2% | 10th: 86.6%',
  },
]

export type Certification = {
  title: string
  issuer: string
  year: string
  badge?: string
  link?: string
  linkText?: string
}

export const certifications: Certification[] = [
  { title: 'Data Analytics Job Simulation', issuer: 'Deloitte Australia via Forage', year: '2026', link: 'https://www.theforage.com/completion-certificates/9PBTqmSxAf6zZTseP/io9DzWKe3PTsiS6GG_9PBTqmSxAf6zZTseP_69c862132b33dcd01d6f1ad3_1774753108709_completion_certificate.pdf' },
  { title: 'Introduction to MS Excel', issuer: 'Simplilearn (Microsoft)', year: '2026', link: 'https://certificates.simplicdn.net/share/10009800_10170731_1774528277445.pdf' },
  { title: 'Reinforcement Learning', issuer: 'NPTEL • IIT Madras', year: '2026', link: '/NOC26CS134S855401070.jpg' },
  { title: 'Psychology of Learning', issuer: 'NPTEL • IIT Kharagpur', year: '2026', badge: 'Elite • Top 1% • 100%', link: '/NOC26HS206S355400301 (1).pdf' },
]

export type Achievement = {
  title: string
  event: string
  placement: string
  accent: 'cyan' | 'magenta' | 'violet' | 'gold'
  certificate?: string
}

export const achievements: Achievement[] = [
  {
    title: 'India Run Hackathon 2026',
    event: 'Participant',
    placement: 'Rapid solution prototyping',
    accent: 'gold',
  },
  {
    title: 'Xebia Hackathons',
    event: 'Participant',
    placement: 'Completed 2 Hackathons',
    accent: 'cyan',
  },
  {
    title: 'The NorthCap University',
    event: 'Active Member',
    placement: 'Technical & Cultural Events',
    accent: 'magenta',
  },
  {
    title: 'Orchestrate - Global Hackathon',
    event: 'Participant',
    placement: 'Global Hackathon',
    accent: 'gold',
    certificate: '/28893388_image.png',
  },
]

export type ActivityItem = {
  title: string
  event: string
  role: string
  accent: 'cyan' | 'magenta' | 'violet' | 'gold'
  link?: string
  linkText?: string
}

export const activities: ActivityItem[] = [
  {
    title: 'NASA - Mother of Hubble',
    event: 'Nancy Grace Roman Space Telescope',
    role: 'Boarding Pass',
    accent: 'violet',
    link: '/boarding-pass-Nitesh-Singh.jpeg',
    linkText: 'Boarding Pass',
  },
  {
    title: 'AI Skills Fest',
    event: 'Microsoft Event',
    role: 'Participant',
    accent: 'cyan',
    link: 'https://www.credly.com/badges/d0e05a9c-9e8b-4b41-b2e3-2d36bafd2f58',
    linkText: 'Badge',
  },
]

export const navLinks = [
  { label: 'About', href: '#about' },
  { label: 'Skills', href: '#skills' },
  { label: 'Projects', href: '#projects' },
  { label: 'Experience', href: '#experience' },
  { label: 'Education', href: '#education' },
  { label: 'Certifications', href: '#certifications' },
  { label: 'Achievements', href: '#achievements' },
  { label: 'Activity', href: '#activity' },
  { label: 'Contact', href: '#contact' },
]
