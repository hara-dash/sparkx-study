/**
 * Study Spark Support Ticket Helper
 * Clean, lightweight, student-friendly ticket generator.
 */

export interface SupportTicketOptions {
  category?: string;
  title?: string;
  description?: string;
  userEmail?: string;
  userId?: string;
  contextSnippet?: string;
}

export interface GeneratedTicket {
  ticketId: string;
  category: string;
  emailSubject: string;
  emailBody: string;
  mailtoUrl: string;
  gmailComposeUrl: string;
}

export const SUPPORT_EMAIL = "studysparkx@yahoo.com";

/**
 * Clean & memorable 4-digit ticket reference: e.g. SPK-4821
 */
export function generateTicketId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `SPK-${num}`;
}

/**
 * Creates a clean, distraction-free email template without scary data dumps or ASCII borders.
 */
export function createSupportTicket(options: SupportTicketOptions = {}): GeneratedTicket {
  const ticketId = generateTicketId();
  const category = options.category || "General Support";
  const title = options.title?.trim() || category;
  const description = options.description?.trim() || "";

  // Clean, focused subject line
  const emailSubject = `[Ticket #${ticketId}] ${title.slice(0, 50)}`;

  // Human, simple email body
  const lines: string[] = [
    "Hi Study Spark Team,",
    "",
    description || "Describe your issue or query here...",
    "",
    "---",
    `Ticket ID: #${ticketId}`,
    `Topic: ${category}`,
  ];

  if (options.contextSnippet) {
    lines.push("", "App Context:", options.contextSnippet);
  }

  const emailBody = lines.join("\n");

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
  };
}

export function openSupportTicket(options: SupportTicketOptions = {}): GeneratedTicket {
  const ticket = createSupportTicket(options);
  if (typeof window !== "undefined") {
    window.location.href = ticket.mailtoUrl;
  }
  return ticket;
}
