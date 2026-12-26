import { InstaticRefusal } from "../siteSetup/instaticSite";
import { UserError } from "../../utils/userError";

/** What went wrong putting a template on a website, for its customer. */
export function templateProblemFor(error: unknown): string {
  if (error instanceof UserError) return error.message;
  switch (error instanceof InstaticRefusal ? error.code : null) {
    case "unsupported":
      return "Your website needs an update before it can take templates. Redeploy it, then try again";
    case "site-in-use":
      return "Your website already has content, so the template was not put on it. Use it in a branch instead";
    case "needs-bootstrap":
      return "Your website is not set up yet. Redeploy it, then try again";
    case "bad-template":
      return "This template's file could not be read. Contact us and we will fix it";
    default:
      return "The template could not be added. Try again in a few minutes, or contact us";
  }
}

/** A branch name that tells two uses of one template apart. */
export function templateBranchName(templateName: string, at: Date): string {
  const day = at.toISOString().slice(0, 10);
  return `${templateName.slice(0, 60).trim()} ${day}`;
}
