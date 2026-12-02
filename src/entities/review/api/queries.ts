import { defineQuery } from "groq";

export const lastReviewsQuery =
  defineQuery(`*[_type == "review" && verified == true] | order(_createdAt desc)[0...3] {
  _id,
  name,
  text,
  _createdAt,
}`);
export const allReviewsQuery =
  defineQuery(`*[_type == "review" && verified == true] | order(_createdAt desc) {
  _id,
  name,
  text,
  _createdAt,
}`);
