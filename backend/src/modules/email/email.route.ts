import { Router } from "express";
import { emailRateLimit } from "../../middleware/rateLimit";
import { requireUser } from "../../middleware/requireUser";
import { EmailController } from "./email.controller";

const router = Router();
const emailController = new EmailController();
const WEBSITE = "/website/:productId";
const MAILBOX = `${WEBSITE}/mailboxes/:localPart`;

// Email on the signed-in user's own websites' domains.
router.use(requireUser);

router.get(WEBSITE, emailController.forWebsite);
router.post(WEBSITE, emailRateLimit, emailController.start);
router.delete(WEBSITE, emailRateLimit, emailController.cancel);
router.put(`${WEBSITE}/choice`, emailRateLimit, emailController.choose);
router.put(`${WEBSITE}/domain`, emailRateLimit, emailController.changeDomain);
router.post(`${WEBSITE}/payment`, emailRateLimit, emailController.pay);
router.post(`${WEBSITE}/check`, emailRateLimit, emailController.check);
router.get(`${WEBSITE}/mailboxes`, emailController.mailboxes);
router.post(
  `${WEBSITE}/mailboxes`,
  emailRateLimit,
  emailController.createMailbox,
);
router.patch(MAILBOX, emailRateLimit, emailController.updateMailbox);
router.delete(MAILBOX, emailRateLimit, emailController.removeMailbox);
router.post(
  `${MAILBOX}/reset-password`,
  emailRateLimit,
  emailController.resetPassword,
);
router.post(`${MAILBOX}/webmail`, emailRateLimit, emailController.webmail);

export default router;
