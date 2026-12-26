export interface Member {
  name: string;
  role?: string;
  note?: string;
  /** Plays in Team DDMM, the club CTF team. */
  ddmm?: boolean;
  image: string;
  /** Which part of a tall photo to show, when the top isn't the right part. */
  crop?: string;
  linkedin?: string;
  instagram?: string;
}

const leadership: Member[] = [
  {
    name: "Dhanush Reddy",
    role: "Club President",
    ddmm: true,
    image: "/members/president.jpg",
    linkedin: "https://www.linkedin.com/in/dhanush3105/",
    instagram: "https://www.instagram.com/dhanush_reddy_31",
  },
  {
    name: "Shreyas Behara",
    role: "Vice President",
    note: "Amazon ML Summer School Cohort",
    image: "/members/vp1.png",
    linkedin: "https://www.linkedin.com/in/shreyas-behara/",
    instagram: "https://www.instagram.com/shreyasbehara_30?igsh=MWswZjhmN3ZveGp3Nw%3D%3D",
  },
  {
    name: "K.Manogna",
    role: "Vice President",
    note: "Core Member",
    image: "/members/vp2.png",
    linkedin: "https://www.linkedin.com/in/manogna-kundam-9a0a63376/",
    instagram: "https://www.instagram.com/manognareddyy?igsh=cTY3bWV0OTlpNnNw",
  },
];

const leads: Member[] = [
  {
    name: "S.S.S.Venkatesh",
    role: "Technical & Logistics Lead",
    ddmm: true,
    image: "/members/lead_tech.png",
    linkedin: "https://www.linkedin.com/in/s-s-s-venkatesh-ab0859291/",
    instagram: "https://www.instagram.com/venkysama333/",
  },
  {
    name: "Vaishnavi Pratha",
    role: "Designing Head",
    note: "Creative Director & Visual Media Lead",
    image: "/members/lead_design.png",
    linkedin: "https://www.linkedin.com/in/vaishnavipratha7/",
  },
  {
    name: "Vikram Aditya",
    role: "Social Media Head",
    note: "Outreach & Social Media Handler",
    image: "/members/lead_social1.png",
    crop: "50% 45%",
    linkedin: "https://www.linkedin.com/in/atragada-vikramaditya-026697303/",
    instagram: "https://www.instagram.com/vikramaditya.atragada?igsh=MWsxdDI0aDhudnlxcg%3D%3D",
  },
  {
    name: "G.Vaishnavi",
    role: "Social Media Head",
    note: "Content Strategy & Copywriting",
    image: "/members/lead_social2.png",
    linkedin: "https://www.linkedin.com/in/vaishnavi-gajula-0b369b303/",
    instagram: "https://www.instagram.com/_vaishnavigajula_?igsh=ajB3N2x2NHA3YXps",
  },
  {
    name: "Gunjana Kachuwah",
    role: "Operations Lead",
    note: "Event Strategy & Public Relations",
    image: "/members/lead_ops.png",
    linkedin: "https://www.linkedin.com/in/gunjana-kachuwah/",
    instagram: "https://www.instagram.com/gunjana_kachuwah?igsh=cXliYnhja3Bhcmc1",
  },
];

const core: Member[] = [
  {
    name: "K.Harshith Subramanyam",
    ddmm: true,
    image: "/members/core1.png",
    linkedin: "https://www.linkedin.com/in/kakumanu-harshith-subrahmanyam-56455a255/",
    instagram: "https://www.instagram.com/suubbbuu/",
  },
  {
    name: "V.Padmavathi Pranathi",
    note: "EY Intern",
    image: "/members/core2.png",
    linkedin: "https://www.linkedin.com/in/v-padmavathi-pranathi-5165a8359/",
    instagram: "https://www.instagram.com/_padmavathipranathi/",
  },
  {
    name: "Sai Lasya",
    image: "/members/core3.png",
    linkedin: "https://www.linkedin.com/in/lasya-k-376740318/",
    instagram: "https://www.instagram.com/lasya_jpg/",
  },
  {
    name: "Harsh Jha",
    image: "/members/core4.png",
    linkedin: "https://www.linkedin.com/in/harsh-jha-883aa5327/",
    instagram: "https://www.instagram.com/markjhaash/",
  },
  {
    name: "Saathvik",
    image: "/members/core5.png",
    linkedin: "https://www.linkedin.com/in/saathvik-vinnakota-007838363/",
    instagram: "https://www.instagram.com/s4a.thv1k/",
  },
  {
    name: "Mohammed Adil Ahmed",
    note: "Ex-NIT Warangal Intern",
    image: "/members/core6.png",
    linkedin: "https://www.linkedin.com/in/mohammed-adil-ahmed-shareef-445586323/",
  },
];

const newMembers: Member[] = [
  {
    name: "Dhanush",
    image: "/members/talent1.jpg",
    linkedin: "https://www.linkedin.com/in/velaga-dhanush-093280381?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    instagram: "https://www.instagram.com/velaga_dhanush?igsi=MWt4M3Zyemk1aWRrZQ==",
  },
  {
    name: "Aaniya Jupelly",
    image: "/members/talent2.jpg",
    linkedin: "https://www.linkedin.com/in/aaniya-jupelly",
    instagram: "https://www.instagram.com/aaniya._.06?igsi=eXFoZzFkYzJuNXd",
  },
  {
    name: "K Sreeraajita",
    image: "/members/talent3.jpg",
    linkedin: "https://www.linkedin.com/in/sreeraajita-k-400357381?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    instagram: "https://www.instagram.com/ksreeraajita?igsi=NjVhN2JuaDJpMWNn",
  },
  {
    name: "Mayank Pandey",
    image: "/members/talent4.jpg",
    linkedin: "https://www.linkedin.com/in/mayankpandey-security-researcher?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    instagram: "https://www.instagram.com/mayank.pandey06?igsi=MTZldW9zZml1OGRhcA==",
  },
  {
    name: "Ram Sai Reddy",
    image: "/members/talent5.jpg",
    linkedin: "https://www.linkedin.com/in/ram-sai-reddy-r-964076381",
    instagram: "https://www.instagram.com/ram_silo08?utm_source=qr&igsi=MXE3bnNpbTV3ZTRjbA==",
  },
  {
    name: "Hansika Vasagiri",
    image: "/members/talent6.jpg",
    linkedin: "https://www.linkedin.com/in/hansika-vasagiri?utm_source=share_via&utm_content=profile&utm_medium=member_ios",
    instagram: "https://www.instagram.com/hansika.0709?igsi=bGlya3o5ODJ6ZTVy&utm_source=qr",
  },
  {
    name: "Chintham Keerthi Reddy",
    image: "/members/talent7.jpg",
    linkedin: "https://www.linkedin.com/in/keerthii-reddy-chintham-14bb033b6?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    instagram: "https://www.instagram.com/keeerthyyyyy.0?igsi=MW4zYzJqcGZ2aTEwNQ==",
  },
];

export const memberGroups = [
  { id: "leadership", title: "Leadership", members: leadership },
  { id: "leads", title: "Team leads", members: leads },
  { id: "core", title: "Core members", members: core },
  { id: "new-members", title: "Fresh talent", members: newMembers },
];

export const memberCount = memberGroups.reduce((total, group) => total + group.members.length, 0);
