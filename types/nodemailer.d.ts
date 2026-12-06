declare module "nodemailer" {
  export interface SmtpTransportOptions {
    host: string;
    port: number;
    secure: boolean;
    requireTLS: boolean;
    auth: { user: string; pass: string };
    connectionTimeout?: number;
    greetingTimeout?: number;
    socketTimeout?: number;
  }

  export interface MailOptions {
    from: string;
    to: string;
    subject: string;
    text: string;
  }

  export interface Transporter {
    sendMail(options: MailOptions): Promise<unknown>;
  }

  const nodemailer: {
    createTransport(options: SmtpTransportOptions): Transporter;
  };

  export default nodemailer;
}
