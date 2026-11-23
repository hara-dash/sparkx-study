/**
 * Study SparkX Enterprise Support Desk & Ticket Dispatcher
 * Generates standardized, professional tech-company ticket manifests with client diagnostics.
 */

export interface SupportTicketOptions {
  category?: string;
  title?: string;
  description?: string;
  userEmail?: string;
  userId?: string;
  source?: string;
  contextSnippet?: string;
  reproductionSteps?: string[];
}

export interface SystemDiagnostics {
  appVersion: string;
  environment: string;
  osAndBrowser: string;
  viewport: string;
  localTime: string;
  utcTime: string;
  origin: string;
  route: string;
  connectionType?: string;
}

export interface GeneratedTicket {
  ticketId: string;
  category: string;
  emailSubject: string;
  emailBody: string;
  mailtoUrl: string;
  gmailComposeUrl: string;
  diagnostics: SystemDiagnostics;
}

export const SUPPORT_EMAIL = "studysparkx@yahoo.com";

/**
 * Generate a unique, professional enterprise ticket ID
 * e.g. SPK-TKT-849204
 */
export function generateTicketId(): string {
  const timestamp = Date.now().toString(36).toUpperCase().slice(-3);
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `SPK-TKT-${timestamp}${randomNum}`;
}

/**
 * Safely extract client diagnostics in browser
 */
export function getSystemDiagnostics(): SystemDiagnostics {
  if (typeof window === "undefined") {
    return {
      appVersion: "Study SparkX Web v2.4 (Production)",
      environment: "Cloudflare Edge",
      osAndBrowser: "Server Environment",
      viewport: "N/A",
      localTime: new Date().toLocaleString(),
      utcTime: new Date().toISOString(),
      origin: "https://sparkx-study.pages.dev",
      route: "/",
    };
  }

  const ua = navigator.userAgent || "";
  let os = "Desktop / Unknown OS";
  if (/windows phone/i.test(ua)) os = "Windows Phone";
  else if (/win/i.test(ua)) os = "Windows";
  else if (/android/i.test(ua)) os = "Android OS";
  else if (/ipad|iphone|ipod/i.test(ua)) os = "iOS (Apple)";
  else if (/mac/i.test(ua)) os = "macOS";
  else if (/linux/i.test(ua)) os = "Linux";

  let browser = "Web Browser";
  if (/edg/i.test(ua)) browser = "Microsoft Edge";
  else if (/chrome|crios/i.test(ua)) browser = "Google Chrome";
  else if (/firefox|fxios/i.test(ua)) browser = "Mozilla Firefox";
  else if (/safari/i.test(ua)) browser = "Apple Safari";
  else if (/opera|opr/i.test(ua)) browser = "Opera";

  const viewport = `${window.innerWidth}x${window.innerHeight}`;
  const now = new Date();

  return {
    appVersion: "Study SparkX v2.4 (Production Edge)",
    environment: "Cloudflare Pages (Live)",
    osAndBrowser: `${os} · ${browser}`,
    viewport,
    localTime: now.toLocaleString(),
    utcTime: now.toISOString(),
    origin: window.location.origin || "https://sparkx-study.pages.dev",
    route: window.location.pathname || "/",
  };
}

/**
 * Build the ultra-professional support ticket email manifest
 */
export function createSupportTicket(options: SupportTicketOptions = {}): GeneratedTicket {
  const ticketId = generateTicketId();
  const category = options.category || "General Support";
  const title = options.title?.trim() || "Inquiry & Assistance";
  const description = options.description?.trim() || "";
  const diagnostics = getSystemDiagnostics();
  const userAccount = options.userEmail || (options.userId ? `UID: ${options.userId}` : "Unregistered Student");

  // Subject line formatted like enterprise desk (Linear / Stripe / GitHub)
  const emailSubject = `[Study Spark Ticket #${ticketId}] [${category}] ${title.slice(0, 60)}`;

  // Formatted ASCII-boxed body
  const emailBody = [
    "================================================================================",
    "  STUDY SPARKX OFFICIAL SUPPORT DESK // INTAKE DISPATCH",
    "================================================================================",
    `TICKET REF  : ${ticketId}`,
    `CATEGORY    : ${category}`,
    `PRIORITY    : High / Standard Student Care`,
    `DATE/TIME   : ${diagnostics.localTime} (${diagnostics.utcTime})`,
    `ENVIRONMENT : ${diagnostics.environment} · ${diagnostics.appVersion}`,
    `CLIENT ENV  : ${diagnostics.osAndBrowser} (Viewport: ${diagnostics.viewport})`,
    `PAGE ROUTE  : ${diagnostics.route}`,
    `USER ACCT   : ${userAccount}`,
    "================================================================================",
    "",
    "[1] ISSUE / INQUIRY OVERVIEW",
    "--------------------------------------------------------------------------------",
    description || "(Please describe your question, bug report, or feature request in detail)",
    "",
    "[2] REPRODUCTION / CONTEXT DETAILS",
    "--------------------------------------------------------------------------------",
    "• What I was trying to do: ",
    "• What actually occurred: ",
    "• What I expected to happen: ",
    "",
    options.contextSnippet ? [
      "[3] ATTACHED APP CONTEXT / SPARK AI SESSION",
      "--------------------------------------------------------------------------------",
      options.contextSnippet,
      "",
    ].join("\n") : "",
    "[4] SCREENSHOTS / ATTACHMENTS",
    "--------------------------------------------------------------------------------",
    "(If you have an error screenshot or screen recording, please attach it to this email)",
    "",
    "--------------------------------------------------------------------------------",
    `Automated Intake Dispatcher | Reference: ${ticketId}`,
    "Study Spark Customer Reliability Team • https://sparkx-study.pages.dev",
    "Note: Please keep the Ticket ID in the subject line to ensure automated thread tracking.",
    "================================================================================",
  ].filter(Boolean).join("\n");

  const encodedSubject = encodeURIComponent(emailSubject);
  const encodedBody = encodeURIComponent(emailBody);

  const mailtoUrl = `mailto:${SUPPORT_EMAIL}?subject=${encodedSubject}&body=${encodedBody}`;
  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${SUPPORT_EMAIL}&su=${encodedSubject}&body=${encodedBody}`;

  return {
    ticketId,
    category,
    emailSubject,
    emailBody,
    mailtoUrl,
    gmailComposeUrl,
    diagnostics,
  };
}

/**
 * Helper to launch the best email client experience (or open Gmail web)
 */
export function openSupportTicket(options: SupportTicketOptions = {}): GeneratedTicket {
  const ticket = createSupportTicket(options);
  if (typeof window !== "undefined") {
    // Open mailto link
    window.location.href = ticket.mailtoUrl;
  }
  return ticket;
}
