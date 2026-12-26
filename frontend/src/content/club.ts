export const contact = {
  email: "cybersecurityclub@gcet.edu.in",
  whatsappUrl: "https://wa.me/919866930336",
  whatsappLabel: "+91 98669 30336",
  whatsappName: "Dhanush (President, CS Club)",
  college: "Geethanjali College of Engineering and Technology",
  address: "Keesara, Cheeryal, Hyderabad-501301",
};

export const socials = [
  { label: "Instagram", href: "https://www.instagram.com/cybersecurity_club_gcet/" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/cyber-security-club-gcet-72572a378/" },
  { label: "GitHub", href: "https://github.com/cyber438" },
];

export const DDMM_URL = "https://ddmm-ctf.vercel.app/";

/** Events the club runs again and again. One-off events come from the Events sheet. */
export const programmes = [
  {
    name: "Cyber Congress",
    summary: "Talks and hands-on labs, from everyday threats to threat intelligence.",
    detail:
      "Starts with common threats, safe habits and careers in security, then moves on to machine learning, threat intelligence and defensive design. It ends with practical labs in Wireshark and Burp Suite.",
  },
  {
    name: "Chakravyuh",
    summary: "Our signature capture-the-flag contest.",
    detail:
      "Challenges cover cryptography, reverse engineering, web exploitation, network forensics and binary analysis.",
  },
  {
    name: "Shastra",
    summary: "A one-day event that teaches security through games.",
    detail: "A fun day of interactive games, each one built around a cybersecurity topic.",
  },
];

/**
 * Posters by event ID. To add one, save the image in public/ and add a line here.
 * An event without a line is shown without a poster.
 */
export const eventPosters: Record<string, string> = {
  "evt-03": "/event-poster.webp",
};

export const moments = [
  { src: "/moments/img-3169.webp", alt: "A full auditorium of students at a club event" },
  { src: "/moments/img-1103.webp", alt: "Students working together around laptops" },
  { src: "/moments/dsc00125.webp", alt: "Faculty and guests lighting the lamp to open an event" },
  { src: "/moments/img-3951.webp", alt: "Club members seen from behind in their club T-shirts" },
  { src: "/moments/img-0924.webp", alt: "The Cyber Congress 4.0 banner" },
  { src: "/moments/mg-0503.webp", alt: "The club team posing for a group photo" },
];

export const ddmm = {
  skills: ["Web exploitation", "Reverse engineering", "OSINT", "Cryptography", "Digital forensics"],
  history: [
    { when: "2024", what: "Team formed", detail: "Started as a small group practising offensive security together." },
    { when: "Early 2025", what: "First regional CTF", detail: "Competed in web and OSINT challenges." },
    {
      when: "Late 2025",
      what: "1st place, Inception CTF 2025",
      detail:
        "G H Dhanush Reddy, Vyshnav DesiReddy and Kakumanu Harshith won overall. S S S Venkatesh came 2nd with Team TryHack. Prizes included ACP credentials and K7 Security licences.",
    },
    {
      when: "2026",
      what: "2nd of 212 teams, HackZero '26",
      detail:
        "A 24-hour national contest run by OWASP at VIT Bhopal, played by G H Dhanush Reddy, S S S Venkatesh, Kakumanu Harshith and Vyshnav DesiReddy.",
    },
  ],
};
