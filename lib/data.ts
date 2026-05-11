export interface Review {
  clientName: string
  rating: number
  comment: string
  date: string
}

export interface Tutor {
  id: string | number
  user_id?: string
  name: string
  subjects: string[]
  experience: string
  fees: string
  city: string
  image: string
  rating: number
  reviewCount: number
  topRated?: boolean
  mode?: "online" | "offline" | "both"
  reviews?: Review[]
  isFeatured?: boolean
  isVerified?: boolean
  featuredPlan?: "badge" | "top3" | "spotlight"
  verificationStatus?: "none" | "pending" | "approved" | "rejected"
  showcaseImages?: string[]
}

export const tutors: Tutor[] = [
  {
    id: 1,
    name: "Priya Sharma",
    subjects: ["Mathematics", "Physics"],
    experience: "8 years",
    fees: "800/hr",
    city: "Delhi",
    image: "/tutors/tutor-1.jpg",
    rating: 4.9,
    reviewCount: 47,
    topRated: true,
    mode: "both",
    isFeatured: true,
    isVerified: true,
    featuredPlan: "spotlight",
    verificationStatus: "approved",
    reviews: [
      { clientName: "Meena K.", rating: 5, comment: "Priya is an exceptional teacher. My daughter's math scores went from B to A+ in two months.", date: "2026-01-15" },
      { clientName: "Rahul S.", rating: 5, comment: "Very patient and explains concepts clearly. Highly recommended for JEE prep.", date: "2026-01-02" },
      { clientName: "Deepa M.", rating: 4, comment: "Great at building fundamentals. My son finally understands calculus.", date: "2025-12-20" },
    ],
  },
  {
    id: 2,
    name: "Rajesh Kumar",
    subjects: ["Chemistry", "Biology"],
    experience: "12 years",
    fees: "1000/hr",
    city: "Mumbai",
    image: "/tutors/tutor-2.jpg",
    rating: 4.8,
    reviewCount: 35,
    topRated: true,
    mode: "offline",
    isFeatured: true,
    isVerified: true,
    featuredPlan: "top3",
    verificationStatus: "approved",
    reviews: [
      { clientName: "Pooja M.", rating: 5, comment: "Rajesh sir made Chemistry so easy to understand. Best investment for NEET prep.", date: "2026-02-10" },
      { clientName: "Suresh N.", rating: 5, comment: "Extremely knowledgeable and passionate about science. My son loves his classes.", date: "2026-01-25" },
      { clientName: "Kavitha R.", rating: 4, comment: "Very thorough with Biology concepts. Provides excellent study material.", date: "2025-12-18" },
    ],
  },
  {
    id: 3,
    name: "Anita Desai",
    subjects: ["English", "Hindi"],
    experience: "6 years",
    fees: "600/hr",
    city: "Bangalore",
    image: "/tutors/tutor-3.jpg",
    rating: 4.7,
    reviewCount: 23,
    topRated: false,
    mode: "online",
    isFeatured: false,
    isVerified: true,
    verificationStatus: "approved",
    reviews: [
      { clientName: "Priya T.", rating: 5, comment: "Anita ma'am transformed my daughter's English writing skills completely.", date: "2026-02-05" },
      { clientName: "Amit V.", rating: 4, comment: "Engaging teaching style. Great for language improvement.", date: "2026-01-12" },
    ],
  },
  {
    id: 4,
    name: "Vikram Singh",
    subjects: ["Mathematics", "Computer Science"],
    experience: "10 years",
    fees: "1200/hr",
    city: "Hyderabad",
    image: "/tutors/tutor-4.jpg",
    rating: 4.9,
    reviewCount: 41,
    topRated: true,
    mode: "both",
    isFeatured: true,
    isVerified: false,
    featuredPlan: "badge",
    verificationStatus: "pending",
    reviews: [
      { clientName: "Deepak J.", rating: 5, comment: "Vikram sir's coding classes are top-notch. My son got into a great tech internship.", date: "2026-02-18" },
      { clientName: "Nisha P.", rating: 5, comment: "Brilliant at explaining complex math problems step by step.", date: "2026-01-30" },
      { clientName: "Arjun K.", rating: 4, comment: "Very structured approach to teaching. Covers both theory and practical.", date: "2025-12-28" },
    ],
  },
  {
    id: 5,
    name: "Sunita Patel",
    subjects: ["Physics", "Chemistry"],
    experience: "7 years",
    fees: "900/hr",
    city: "Pune",
    image: "/tutors/tutor-5.jpg",
    rating: 4.6,
    reviewCount: 18,
    topRated: false,
    mode: "offline",
    isFeatured: false,
    isVerified: false,
    verificationStatus: "none",
    reviews: [
      { clientName: "Ravi M.", rating: 5, comment: "Sunita ma'am makes even difficult Physics topics feel simple.", date: "2026-01-20" },
      { clientName: "Sonia G.", rating: 4, comment: "Good teacher, very approachable and patient with students.", date: "2025-12-15" },
    ],
  },
  {
    id: 6,
    name: "Amit Verma",
    subjects: ["Biology", "Environmental Science"],
    experience: "5 years",
    fees: "700/hr",
    city: "Chennai",
    image: "/tutors/tutor-6.jpg",
    rating: 4.8,
    reviewCount: 29,
    topRated: true,
    mode: "online",
    isFeatured: false,
    isVerified: true,
    verificationStatus: "approved",
    reviews: [
      { clientName: "Lakshmi S.", rating: 5, comment: "Amit sir's field-study approach to Biology is unique and effective.", date: "2026-02-12" },
      { clientName: "Vinod R.", rating: 5, comment: "My daughter loves his Environmental Science classes. Very inspiring teacher.", date: "2026-01-08" },
      { clientName: "Geeta B.", rating: 4, comment: "Excellent NEET Biology preparation. Very detailed explanations.", date: "2025-12-22" },
    ],
  },
]

export const featuredPlans = [
  {
    id: "badge",
    name: "Featured Badge",
    price: 999,
    period: "month",
    description: "Stand out with a Featured badge on your profile",
    features: [
      "Featured badge on profile card",
      "Increased visibility in search",
      "Priority in filter results",
    ],
    recommended: false,
  },
  {
    id: "top3",
    name: "Top 3 Ranking",
    price: 2999,
    period: "month",
    description: "Appear in the top 3 results for your city",
    features: [
      "Everything in Featured Badge",
      "Top 3 ranking in your city",
      "Highlighted profile card",
      "2x more profile views",
    ],
    recommended: true,
  },
  {
    id: "spotlight",
    name: "City Spotlight",
    price: 5000,
    period: "month",
    description: "Dominate your city with maximum visibility",
    features: [
      "Everything in Top 3 Ranking",
      "City spotlight banner",
      "Featured on homepage",
      "5x more profile views",
      "Priority WhatsApp leads",
    ],
    recommended: false,
  },
]

export const verificationOptions = [
  {
    id: "background",
    name: "Background Verification",
    price: 499,
    description: "Identity and address verification through government ID",
    icon: "shield",
  },
  {
    id: "certificate",
    name: "Certificate Verification",
    price: 999,
    description: "Academic and professional certificate validation",
    icon: "file-check",
  },
  {
    id: "demo",
    name: "Demo Class Review",
    price: 1999,
    description: "Expert review of your teaching through a live demo class",
    icon: "video",
  },
]

export const parentPremiumPlans = [
  {
    id: "basic",
    name: "Free",
    price: 0,
    period: "month",
    description: "Basic access to the platform",
    features: [
      "Browse tutor profiles",
      "Contact tutors via WhatsApp",
      "Save favourite tutors",
    ],
    limitations: [
      "No advanced comparison",
      "No performance analytics",
      "No AI recommendations",
    ],
    recommended: false,
  },
  {
    id: "premium",
    name: "Premium",
    price: 99,
    period: "month",
    description: "Unlock powerful tools to find the perfect tutor",
    features: [
      "Everything in Free plan",
      "Advanced tutor comparison",
      "Performance analytics",
      "Fee benchmarking tools",
      "AI-based tutor recommendations",
      "Priority support",
    ],
    limitations: [],
    recommended: true,
  },
  {
    id: "premium-annual",
    name: "Premium Annual",
    price: 199,
    period: "year",
    description: "Best value - save over 40% with annual billing",
    features: [
      "Everything in Premium plan",
      "Early access to new features",
      "Exclusive parent community",
      "Monthly tutor performance reports",
      "Dedicated support manager",
    ],
    limitations: [],
    recommended: false,
  },
]

export const seoPages = [
  {
    slug: "best-neet-coaching",
    title: "Best NEET Coaching",
    exam: "NEET",
    type: "coaching" as const,
  },
  {
    slug: "top-jee-coaching",
    title: "Top JEE Coaching",
    exam: "JEE",
    type: "coaching" as const,
  },
  {
    slug: "allen-vs-physicswallah-comparison",
    title: "Allen vs PhysicsWallah Comparison",
    exam: "NEET/JEE",
    type: "comparison" as const,
  },
  {
    slug: "top-10-tutors-near-me",
    title: "Top 10 Tutors Near Me",
    exam: "General",
    type: "listing" as const,
  },
]

export const subjects = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "English",
  "Hindi",
  "Computer Science",
  "Environmental Science",
  "Social Science",
  "Economics",
]

export const classes = [
  "Class 1-5",
  "Class 6-8",
  "Class 9-10",
  "Class 11-12",
  "College",
  "Competitive Exams",
]

export const cities = [
  "Delhi",
  "Mumbai",
  "Hyderabad",
  "Bangalore",
  "Chennai",
  "Kolkata",
  "Pune",
  "Ahmedabad",
  "Jaipur",
  "Lucknow",
  "Kanpur",
  "Indore",
  "Bhopal",
  "Patna",
  "Chandigarh",
  "Nagpur",
  "Surat",
  "Coimbatore",
  "Kochi",
  "Visakhapatnam",
  "Gurgaon",
  "Noida",
  "Thiruvananthapuram",
  "Vadodara",
  "Mysore",
  "Ranchi",
  "Guwahati",
  "Dehradun",
  "Agra",
  "Varanasi",
]
