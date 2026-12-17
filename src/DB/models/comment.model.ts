

import mongoose, { Types, Model, HydratedDocument } from "mongoose";
import { NotificationModel } from "./notification.model";

export interface IComment {
  content: string;
  postId: Types.ObjectId;
  parentId?: Types.ObjectId | null;
  createdBy: Types.ObjectId;
}

export type CommentDocument = HydratedDocument<IComment>;

const commentSchema = new mongoose.Schema<IComment>(
  {
    content: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },
    postId: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true, index: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: null, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  },
  { timestamps: true }
);


commentSchema.pre("deleteOne", { document: true, query: false }, async function () {
  await deleteCommentsCascade({ _id: this._id });
});

export const CommentModel =
  (mongoose.models.Comment as Model<IComment>) ||
  mongoose.model<IComment>("Comment", commentSchema);


export const deleteCommentsCascade = async (filter: Record<string, any>) => {
  const roots = await CommentModel.find(filter).distinct("_id");
  if (roots.length === 0) return;

  const replies = await CommentModel.find({ parentId: { $in: roots } }).distinct("_id");
  const ids = [...roots, ...replies];

  await NotificationModel.deleteMany({ target_id: { $in: ids } });
  await CommentModel.deleteMany({ _id: { $in: ids } });
};