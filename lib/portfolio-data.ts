export const profile = {
  name: 'Nitesh Singh',
  role: 'Applied ML & Data Analytics',
  tagline:
    'I build models to estimate earthquake damage, spot road defects and test traffic signals in simulation.',
  location: 'Gurugram, India',
  email: 'niteshsinghsrajput1205@gmail.com',
  resumeUrl: '/Nitesh_Singh.pdf',
  socials: {
    github: 'https://github.com/NiteshSingh3228',
    linkedin: 'https://www.linkedin.com/in/nitesh-singh-25a8b2321',
    instagram: 'https://www.instagram.com/nitesh_shekhawat10/',
    upwork: 'https://www.upwork.com/freelancers/~01a0bbc01aed09f1ec?mp_source=share',
  },
}

export const navLinks = [
  ['hero', 'Home'],
  ['about', 'About'],
  ['skills', 'Skills'],
  ['projects', 'Projects'],
  ['experience', 'Experience'],
]

export const sectionIndex = [
  ...navLinks.slice(0, 2),
  ['education', 'Education'],
  ...navLinks.slice(2),
  ['certifications', 'Certificates'],
  ['achievements', 'Achievements'],
  ['hackathons', 'Hackathons'],
  ['github', 'GitHub'],
  ['activity', 'Activities'],
  ['beyond', 'Beyond coding'],
  ['resume', 'Résumé'],
  ['contact', 'Contact'],
]

export const degree = {
  university: 'The NorthCap University',
  graduation: 2028,
  status: 'In progress',
  cgpa: 8.09,
}

export const degreePeriod = `2024 – ${degree.graduation}`

export const education = [
  {
    year: `${degreePeriod} · Expected`,
    school: `${degree.university}, Gurugram`,
    title: 'B.Tech in Computer Science Engineering',
    grade: `${degree.cgpa} / 10`,
    note: 'CGPA through year two',
  },
  {
    year: '2023',
    school: 'MLP International School, Haryana',
    title: 'Class XII · Science (PCM)',
    grade: '79.2%',
    note: 'CBSE',
  },
  { year: '2021', school: 'Secondary education', title: 'Class X', grade: '86.6%', note: 'CBSE' },
]

export const repo = (name: string) => profile.socials.github + '/' + name
const forecastFiles = 'https://drive.google.com/drive/folders/1iSLtnavuUZZAGTJWKhj4QV6cJ3ZSCmNe'

export type Project = {
  id: string
  title: string
  category: string
  question: string
  work: string
  approach: string
  result: string
  limit: string
  tools: string[]
  link: string
  demo?: string
  note?: string
}

export const projects: Project[] = [
  {
    id: 'seismic',
    title: 'Seismic Guard V1',
    category: 'Machine learning',
    question: 'How much damage might a building sustain in an earthquake?',
    work: 'I used 260,601 building surveys from Nepal to estimate three grades of earthquake damage.',
    approach:
      'I engineered features from building age, materials and location. The web dashboard presents the ensemble’s class probabilities. I also built an offline Tkinter version.',
    result:
      'The web benchmark reports 83.4% micro-F1. The offline desktop project reports 81.1% macro-F1. The two scores use different averaging methods.',
    limit:
      'The training records come from the 2015 Gorkha earthquake. A prediction cannot establish whether a building is safe.',
    tools: ['Python', 'Random Forest', 'XGBoost', 'Scikit-learn', 'Next.js', 'Tkinter'],
    link: repo('Earthquake_Damage_Prediction_System'),
    demo: 'https://earthquake-damage-prediction-system.vercel.app/',
  },
  {
    id: 'calroad',
    title: 'CalRoad IQ',
    category: 'Computer vision',
    question: 'Can a road photo help someone locate and review a defect?',
    work: 'I built a photo analysis tool that maps cracks, potholes and waterlogging.',
    approach:
      'A Streamlit app sends the image for visual analysis and looks for GPS coordinates in the EXIF metadata. When those are missing, it can estimate a location from the scene using visual clues and GeoCLIP.',
    result:
      'I combined the detections into a Road Quality Index and mapped the results for review. Unit tests cover the calculation separately from external AI calls.',
    limit:
      'Similar streets can look alike. The estimated coordinates need checking, and the index is a project heuristic without field validation.',
    tools: ['Python', 'Streamlit', 'GeoCLIP', 'GPT-4o mini', 'Plotly', 'GitHub Actions'],
    link: repo('CalRoad-IQ'),
    demo: 'https://calroad-iq-wavrbrgrcrumegmhy7ziyg.streamlit.app/',
    note: 'Streamlit may ask you to wake the app.',
  },
  {
    id: 'traffic',
    title: 'Smart Traffic Signal Optimization',
    category: 'Reinforcement learning',
    question: 'What happens to queues when a controller learns to time traffic lights?',
    work: 'I evaluated Q-learning and deep Q-networks for adaptive traffic signals in SUMO.',
    approach:
      'The controller observes traffic density and stopped vehicles through TraCI. It selects a signal phase and receives a reward based on flow, queues and ambulance delays.',
    result:
      'Across five simulation seeds, our baseline and integrated DQN controllers averaged 12.03 s and 11.57 s of waiting. Mean queues went from 2.36 to 2.26 vehicles.',
    limit:
      'Ambulance wait went up from 0.55 s to 4.09 s. These results describe a simulated junction only.',
    tools: ['Python', 'SUMO', 'TraCI', 'Q-learning', 'DQN'],
    link: repo('Smart_Traffic_Signal_Optimization_Using_Reinforcement_Learning'),
  },
  {
    id: 'billing',
    title: 'Supermarket Billing System',
    category: 'Desktop application',
    question: 'How can a cashier turn a product list into an itemised bill?',
    work: 'I wrote a Java desktop application to manage products, update a cart and generate receipts.',
    approach:
      'I used object-oriented Java to keep product data, cart operations and receipt generation separate.',
    result:
      'The repository includes example bill output. Try the illustrative checkout below to follow the calculation.',
    limit:
      'This is a local checkout exercise. I have no production throughput or payment-processing results.',
    tools: ['Java', 'Object-oriented programming'],
    link: repo('SupermarketBillingSystem'),
  },
  {
    id: 'forecast',
    title: 'Sales forecasting',
    category: 'Analytics · 3Skill',
    question: 'How closely do sales forecasts track actual transactions?',
    work: 'I cleaned more than 30,000 transactions and built KPI reports during my 3Skill internship.',
    approach:
      'I checked for missing values and outliers, organised the sales data for reporting and compared past forecasts with observed sales.',
    result:
      'The sales backtest had a mean absolute percentage error of 15%. I used Power BI to explore profitability by category.',
    limit: 'This measures error on historical data. A different sales mix could change the result.',
    tools: ['Python', 'Excel', 'Power BI', 'Tableau'],
    link: forecastFiles,
  },
]

export const experiences = [
  {
    id: 'prodigy' as const,
    company: 'Prodigy InfoTech',
    role: 'Machine Learning Intern',
    summary: 'I built a house price ensemble and used K-means to group shoppers by income and spending.',
    metrics: [
      ['0.6535', 'House price R²'],
      ['0.555', 'Silhouette · 5 clusters'],
    ],
    period: 'Jul 2026',
    detail:
      'I built an ensemble to predict house prices (R² of 0.6535) and used K-means to group shoppers by income and spending. Five clusters gave a silhouette score of 0.555.',
    links: [
      ['House prices', repo('PRODIGY_ML_01')],
      ['Customer segmentation', repo('PRODIGY_ML_02')],
    ],
  },
  {
    id: '3skill' as const,
    company: '3Skill',
    role: 'Data Analytics Intern',
    summary: 'I analysed transactions in Python and Excel and built Power BI dashboards.',
    metrics: [['−1.78%', 'Furniture profit margin']],
    period: 'Jun – Aug 2026',
    detail:
      'I worked with transaction data in Python and Excel and built dashboards in Power BI. The furniture category stood out with a profit margin of −1.78%.',
    links: [
      ['Sales forecasting', '#forecast'],
      ['Project files', forecastFiles],
    ],
  },
  {
    id: 'cognifyz' as const,
    company: 'Cognifyz IT Solutions',
    role: 'Data Analysis Intern',
    period: 'Jul – Aug 2026',
    detail: 'I completed a one-month data analysis internship alongside my university studies.',
    links: [],
  },
]

export type Credential = {
  title: string
  issuer: string
  subject: string
  date: string
  detail: string
  url?: string
  image?: string
}

export const credentials: Credential[] = [
  {
    title: 'Psychology of Learning',
    issuer: 'NPTEL',
    subject: 'Psychology',
    date: 'Jul – Oct 2026',
    detail: 'IIT Kharagpur · Elite · Top 1% · 100%',
    url: '/psychology-of-learning.pdf',
    image: '/psychology-of-learning.png',
  },
  {
    title: 'Reinforcement Learning',
    issuer: 'NPTEL',
    subject: 'Machine learning',
    date: 'Jul – Oct 2026',
    detail: 'IIT Madras · 12 weeks · 52%',
  },
  {
    title: 'Conservation Economics',
    issuer: 'NPTEL',
    subject: 'Economics',
    date: '2026',
    detail: 'IIT Kanpur · Elite · 82%',
  },
  {
    title: 'Data Analytics Job Simulation',
    issuer: 'Deloitte Australia',
    subject: 'Analytics',
    date: '2026',
    detail: 'Virtual job simulation through Forage.',
    url: 'https://www.theforage.com/completion-certificates/9PBTqmSxAf6zZTseP/io9DzWKe3PTsiS6GG_9PBTqmSxAf6zZTseP_69c862132b33dcd01d6f1ad3_1774753108709_completion_certificate.pdf',
  },
  {
    title: 'Introduction to MS Excel',
    issuer: 'Simplilearn',
    subject: 'Analytics',
    date: '2026',
    detail: 'Spreadsheet fundamentals in Microsoft Excel.',
    url: 'https://certificates.simplicdn.net/share/10009800_10170731_1774528277445.pdf',
  },
  {
    title: 'Machine Learning Internship',
    issuer: 'Prodigy InfoTech',
    subject: 'Machine learning',
    date: 'Aug 2026',
    detail: 'Internship completion · July 2026',
  },
  {
    title: 'Data Analytics Internship',
    issuer: '3Skill',
    subject: 'Analytics',
    date: 'Aug 2026',
    detail: 'Two-month internship completion.',
  },
  {
    title: 'AI Skills Fest',
    issuer: 'Microsoft',
    subject: 'Machine learning',
    date: '2026',
    detail: 'Participation badge',
    url: 'https://www.credly.com/badges/d0e05a9c-9e8b-4b41-b2e3-2d36bafd2f58',
  },
]

export const hackathons = [
  {
    kind: 'router' as const,
    title: 'HackerRank Orchestrate',
    date: 'Aug 2026',
    detail:
      'I built and deployed a WhatsApp agent that sorts incoming messages into alerts, digests and muted items.',
    rank: 822,
    entries: '1,983',
    links: [['Notification router', repo('message-notification-router-orchestrate-triage')]],
  },
  {
    kind: 'india' as const,
    title: 'India Run · Hack2skill',
    date: '2026',
    detail: 'I built prototypes for candidate screening and preliminary health screening.',
    links: [
      ['HireMind AI', repo('HireMind-AI---H2S--The-Data-AI-Challenge')],
      ['Health Screening Assistant', repo('Health-Screening-Assistant---INDIAN-RUN-H2S')],
    ],
  },
  {
    kind: 'xebia' as const,
    title: 'Xebia hackathons',
    date: '2 events',
    detail: 'I took part in two Xebia hackathons.',
    links: [],
  },
]

export const skillGroups = [
  { name: 'Programming', skills: ['Python', 'Java', 'C fundamentals'] },
  {
    name: 'Machine learning',
    skills: ['Scikit-learn', 'Supervised learning', 'Unsupervised learning', 'Random Forest'],
  },
  { name: 'Reinforcement learning', skills: ['Q-learning', 'DQN', 'SUMO'] },
  { name: 'Computer vision', skills: ['Image analysis', 'GeoCLIP', 'EXIF'] },
  {
    name: 'Analytics',
    skills: ['Pandas', 'NumPy', 'Exploratory data analysis', 'Data cleaning', 'Preprocessing', 'Excel'],
  },
  { name: 'Visualisation', skills: ['Power BI', 'Matplotlib', 'Seaborn', 'Tableau', 'Plotly'] },
  { name: 'Databases', skills: ['SQL', 'MySQL', 'MongoDB fundamentals'] },
  { name: 'Web', skills: ['HTML', 'FastAPI', 'React', 'Next.js', 'Streamlit'] },
  {
    name: 'DevOps & tools',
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
    name: 'Core CS',
    skills: [
      'Data structures & algorithms',
      'Object-oriented programming',
      'Operating systems',
      'Computer networks',
      'Database systems',
      'Software engineering fundamentals',
      'Probability & statistics',
    ],
  },
]

export const skillEvidence: Record<string, string[]> = {
  seismic: [
    'Python',
    'Scikit-learn',
    'Supervised learning',
    'Random Forest',
    'React',
    'Next.js',
    'Vercel',
    'Jupyter Notebook',
    'Probability & statistics',
  ],
  calroad: [
    'Python',
    'Image analysis',
    'GeoCLIP',
    'EXIF',
    'Plotly',
    'Streamlit',
    'GitHub Actions',
    'CI/CD',
  ],
  traffic: ['Python', 'Q-learning', 'DQN', 'SUMO'],
  billing: ['Java', 'Object-oriented programming'],
  forecast: ['Power BI', 'Data cleaning', 'Excel', 'Preprocessing', 'Exploratory data analysis', 'Tableau'],
  prodigy: [
    'Scikit-learn',
    'Pandas',
    'NumPy',
    'Matplotlib',
    'Seaborn',
    'Unsupervised learning',
    'Streamlit',
  ],
  github: ['Git', 'GitHub', 'Data structures & algorithms'],
}
