export type ScholarshipRegion = "Pakistan" | "UK" | "US" | "Europe";
export type ScholarshipLevel = "undergrad" | "postgrad" | "both";

export interface Scholarship {
  id: string;
  name: string;
  provider: string;
  region: ScholarshipRegion;
  level: ScholarshipLevel;
  funding: string;
  eligible: string;
  deadlineNote: string;
  link: string;
}

export const SCHOLARSHIPS: Scholarship[] = [
  {
    id: "lums-nop",
    name: "LUMS National Outreach Programme",
    provider: "LUMS",
    region: "Pakistan",
    level: "undergrad",
    funding: "Full tuition and support for eligible students",
    eligible: "Pakistani students from low-income families with strong academic records.",
    deadlineNote: "Applications open each cycle. Check the LUMS NOP page for dates.",
    link: "https://lums.edu.pk/nop",
  },
  {
    id: "hec-ehsaas",
    name: "Ehsaas Undergraduate Scholarship",
    provider: "HEC Pakistan",
    region: "Pakistan",
    level: "undergrad",
    funding: "Tuition and a monthly stipend",
    eligible: "Needy undergraduate students at participating Pakistani public universities.",
    deadlineNote: "Announced by HEC through participating universities. Check HEC for the current round.",
    link: "https://www.hec.gov.pk/",
  },
  {
    id: "peef",
    name: "PEEF Scholarships",
    provider: "Punjab Educational Endowment Fund",
    region: "Pakistan",
    level: "both",
    funding: "Tuition, stipend and other support",
    eligible: "Punjab-domiciled students with strong marks and family income within the PEEF limit.",
    deadlineNote: "Open through colleges and universities each year. Check PEEF for dates.",
    link: "https://www.peef.org.pk/",
  },
  {
    id: "nust-aid",
    name: "NUST Need-Based Financial Aid",
    provider: "NUST",
    region: "Pakistan",
    level: "undergrad",
    funding: "Need-based fee support and scholarships",
    eligible: "Admitted NUST students who show financial need. Merit awards also exist.",
    deadlineNote: "Apply after admission or during the announced window. Check NUST for details.",
    link: "https://nust.edu.pk/",
  },
  {
    id: "aku-aid",
    name: "AKU Financial Assistance",
    provider: "Aga Khan University",
    region: "Pakistan",
    level: "both",
    funding: "Need-based and merit support",
    eligible: "Admitted AKU students, including international students in some programmes.",
    deadlineNote: "Submit with your AKU application or by the aid deadline. Check AKU for details.",
    link: "https://www.aku.edu/",
  },
  {
    id: "chevening",
    name: "Chevening Scholarships",
    provider: "UK Government",
    region: "UK",
    level: "postgrad",
    funding: "Full tuition, living costs, return flights",
    eligible: "Graduates with leadership potential and work experience. Pakistan is an eligible country.",
    deadlineNote: "One main application round each year, usually in the autumn.",
    link: "https://www.chevening.org/scholarships/",
  },
  {
    id: "csc-shared",
    name: "Commonwealth Shared Scholarships",
    provider: "Commonwealth Scholarship Commission",
    region: "UK",
    level: "postgrad",
    funding: "Tuition, airfare, living allowance",
    eligible: "Students from low and middle income Commonwealth countries, including Pakistan.",
    deadlineNote: "Apply through the university and CSC by their published deadlines.",
    link: "https://cscuk.fcdo.gov.uk/",
  },
  {
    id: "fulbright",
    name: "Fulbright Foreign Student Program",
    provider: "USEFP / US Government",
    region: "US",
    level: "postgrad",
    funding: "Tuition, stipend, airfare, insurance",
    eligible: "Pakistani graduates with strong academics, English and a clear research or study plan.",
    deadlineNote: "One annual cycle through USEFP. Check USEFP for dates.",
    link: "https://www.usefpakistan.org/",
  },
  {
    id: "daad",
    name: "DAAD Scholarships",
    provider: "DAAD Germany",
    region: "Europe",
    level: "postgrad",
    funding: "Monthly stipend, travel and study support",
    eligible: "Graduates applying to German master's or research programmes. Rules vary by course.",
    deadlineNote: "Deadlines vary by programme, often between August and January.",
    link: "https://www.daad.de/en/",
  },
  {
    id: "erasmus-mundus",
    name: "Erasmus Mundus Joint Masters",
    provider: "European Union",
    region: "Europe",
    level: "postgrad",
    funding: "Full tuition, travel and monthly allowance",
    eligible: "Applicants from any country for selected joint master's courses.",
    deadlineNote: "Each course has its own deadline, usually late in the year before study.",
    link: "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en",
  },
  {
    id: "turkiye-burslari",
    name: "Türkiye Bursları",
    provider: "Government of Türkiye",
    region: "Europe",
    level: "both",
    funding: "Tuition, stipend, accommodation, health cover",
    eligible: "International students at undergraduate and postgraduate level. Rules vary by programme.",
    deadlineNote: "One main application window each year. Check the official site for dates.",
    link: "https://www.turkiyeburslari.gov.tr/",
  },
];

export const SCHOLARSHIP_REGIONS: Array<"All" | ScholarshipRegion> = ["All", "Pakistan", "UK", "US", "Europe"];
export const SCHOLARSHIP_LEVELS: Array<"All" | ScholarshipLevel> = ["All", "undergrad", "postgrad", "both"];

export const LEVEL_LABELS: Record<ScholarshipLevel, string> = {
  undergrad: "Undergraduate",
  postgrad: "Postgraduate",
  both: "Undergrad & postgrad",
};
