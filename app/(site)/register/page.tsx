import type { Metadata } from "next";
import { RegisterForm } from "./RegisterForm";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Create a Thuringer Meats account to order ahead for pickup or delivery and follow your orders.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}
