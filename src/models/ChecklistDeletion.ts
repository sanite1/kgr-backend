import { Schema, model, Document, Types } from "mongoose";

// A checklist entry that somebody removed. The entry itself is gone
// from the sheet, but management must still be able to see which bus
// and battery it named, who took it off and when.
export interface IChecklistDeletion extends Document {
  date: string; // the business day the entry belonged to
  kind: "security" | "admin";
  busName: string;
  session: "morning" | "evening";
  batteryName: string;
  trips: number;
  addedByName: string;
  addedAt?: Date;
  deletedBy: Types.ObjectId;
  deletedByName: string;
  deletedAt: Date;
}

const checklistDeletionSchema = new Schema<IChecklistDeletion>(
  {
    date: { type: String, required: true, index: true },
    kind: { type: String, enum: ["security", "admin"], required: true },
    busName: { type: String, required: true },
    session: { type: String, enum: ["morning", "evening"], required: true },
    batteryName: { type: String, default: "" },
    trips: { type: Number, default: 0 },
    addedByName: { type: String, default: "" },
    addedAt: { type: Date },
    deletedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    deletedByName: { type: String, default: "" },
    deletedAt: { type: Date, required: true },
  },
  {
    toJSON: {
      transform(_doc, ret: Record<string, any>) {
        delete ret.__v;
        return ret;
      },
    },
  },
);
checklistDeletionSchema.index({ date: 1, deletedAt: -1 });

const ChecklistDeletion = model<IChecklistDeletion>(
  "ChecklistDeletion",
  checklistDeletionSchema,
);
export default ChecklistDeletion;
