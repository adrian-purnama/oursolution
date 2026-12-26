import type { Types } from "mongoose";
import { env } from "../../environment/env";
import { logger } from "../../logger/logger";
import { UserModel } from "../../models/user/user.model";
import { mailer } from "../mail/mail.service";
import {
  absoluteLink,
  notificationService,
} from "../notification/notification.service";

const SOURCE = "modules/domain/domain.notices.ts";
/** The admin page with the domain tasks. */
const TASKS_LINK = "/admin/websites?tab=domains";

async function send(
  users: { userId: string } | { userIds: string[] },
  title: string,
  body: string,
  link: string,
  buttonLabel: string,
): Promise<void> {
  try {
    await notificationService.send(
      { ...users, title, body, link, channels: "both" },
      {
        customEmail: (to) =>
          mailer.sendNotification(to, {
            title,
            body,
            url: absoluteLink(env.appBaseUrl, link),
            buttonLabel,
          }),
      },
    );
  } catch (error) {
    // The task still shows on the page: a missed message stops nothing.
    logger.error(
      `Could not send "${title}": ${error instanceof Error ? error.message : String(error)}`,
      SOURCE,
      "send",
    );
  }
}

/** Tells every admin, in the app and by email. Never throws. */
export async function notifyTeam(
  title: string,
  body: string,
  link = TASKS_LINK,
  buttonLabel = "Open domain tasks",
): Promise<void> {
  const admins = await UserModel.find({
    role: "admin",
    isBlocked: { $ne: true },
  })
    .select("_id")
    .lean()
    .exec();
  if (admins.length === 0) return;
  await send(
    { userIds: admins.map((admin) => admin._id.toString()) },
    title,
    body,
    link,
    buttonLabel,
  );
}

/** Tells a customer, in the app and by email. Never throws. */
export async function notifyOwner(
  userId: Types.ObjectId,
  title: string,
  body: string,
  link: string,
  buttonLabel = "Open",
): Promise<void> {
  await send({ userId: userId.toString() }, title, body, link, buttonLabel);
}
