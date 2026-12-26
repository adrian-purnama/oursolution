import { model, Schema } from "mongoose";
import {
  BILLING_REGIONS,
  USER_ROLES,
  UserInterface,
  type PostalAddress,
} from "./user.interface";

const postalAddressSchema = new Schema<PostalAddress>(
  {
    address: { type: String, required: true },
    city: { type: String, required: true },
    province: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true },
  },
  { _id: false },
);

const userSchema = new Schema<UserInterface>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
    },
    hashedPassword: {
      type: String,
      default: undefined,
    },
    googleId: {
      type: String,
      default: undefined,
      unique: true,
      sparse: true,
    },
    isBlocked: {
      type: Boolean,
      required: true,
      default: false,
    },
    role: {
      type: String,
      required: true,
      enum: USER_ROLES,
      default: "user",
    },
    tokenVersion: {
      type: Number,
      required: true,
      default: 0,
    },
    deployUsername: {
      type: String,
      default: undefined,
      unique: true,
      sparse: true,
    },
    billingRegion: {
      type: String,
      enum: [...BILLING_REGIONS, null],
      default: null,
    },
    billingRegionLocked: {
      type: Boolean,
      default: false,
    },
    // Optional here so existing users stay valid; the website wizard asks.
    fullName: {
      type: String,
      default: undefined,
    },
    phone: {
      type: String,
      default: undefined,
    },
    address: {
      type: postalAddressSchema,
      default: undefined,
    },
  },
  { timestamps: true },
);

export const UserModel = model<UserInterface>("User", userSchema);
