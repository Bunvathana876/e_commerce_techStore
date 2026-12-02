import type { Metadata } from "next";
import AuthForm from "../components/AuthForm";

export const metadata: Metadata = {
  title: "Sign In — Blue Panda Management Console",
};

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
