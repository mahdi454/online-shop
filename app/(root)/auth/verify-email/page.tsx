"use client";

import { Button } from "@/components/ui/button";
import { CircleCheckBig, Mail, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function VerifyEmailPage() {
  const [status, setStatus] = useState<
    "loading" | "success" | "error" | "pending"
  >("loading");
  const [message, setMessage] = useState("");
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const searchParams = useSearchParams();
  const token = searchParams?.get("token");
  const email = searchParams?.get("email");

  useEffect(() => {
    // If there's an email but no token, show "check your email" message
    if (!token && email) {
      setStatus("pending");
      setMessage(
        `Please check your email (${email}) and click the verification link we sent you.`
      );
      return;
    }

    // If there's no token and no email, show error
    if (!token) {
      setStatus("error");
      setMessage("Missing verification token.");
      return;
    }

    const verify = async () => {
      try {
        const res = await fetch("/api/v1/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, email }),
        });

        const { success, message } = await res.json();

        if (!success) {
          if (res.status === 403) {
            setMessage(
              "Your verification link has expired. Please request a new one."
            );
          } else if (res.status === 409) {
            setMessage("Your email is already verified. You can sign in now.");
          } else if (res.status === 400) {
            setMessage(
              "Invalid verification link. Please check your email again."
            );
          } else {
            setMessage(message || "Verification failed. Please try again.");
          }
          setStatus("error");
          return;
        }

        setStatus("success");
        setMessage(message || "Your email has been verified.");
      } catch (error) {
        console.error("Verification error:", error);
        setStatus("error");
        setMessage("A network error occurred. Please try again later.");
      }
    };

    verify();
  }, [token, email]);

  const handleResendVerification = async () => {
    if (!email) {
      setResendMessage(
        "Email address not found. Please try again from the sign-up page."
      );
      return;
    }

    setIsResending(true);
    setResendMessage("");

    try {
      const res = await fetch("/api/v1/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (data.success) {
        setResendMessage(data.message);
      } else {
        setResendMessage(
          data.message ||
            "Failed to resend verification email. Please try again."
        );
      }
    } catch (error) {
      console.error("Resend error:", error);
      setResendMessage("A network error occurred. Please try again later.");
    } finally {
      setIsResending(false);
    }
  };

  const canResend =
    status === "error" &&
    (message.includes("expired") ||
      message.includes("Invalid") ||
      message.includes("network error") ||
      message.includes("Missing"));

  return (
    // <div className="fixed -top-8 left-0 h-screen w-full backdrop-blur-[2px] z-50">
    <div className=" w-full h-screen bg-muted shadow-xl md:absolute md:top-[50%] md:left-[50%] md:w-[820px] md:h-[520px] md:translate-x-[-50%] md:translate-y-[-50%] md:rounded-xl ">
      <div className="flex flex-col md:flex-row w-full h-full">
        <div className="relative w-full aspect-[16/6] md:h-full overflow-hidden md:rounded-s-xl">
          <Image
            src="/image/rob.jpg"
            alt="image"
            width={800}
            height={800}
            className="w-full h-full object-cover"
          />
        </div>

        <div className=" w-full px-8">
          <div>
            {/* <Icons.Logo2
              className="absolute top-4 -left-4 h-14 w-28 mr-2 fill-zinc-900 "
              viewBox="0 20 100 60"
            /> */}
            <h1 className="w-full text-center text-xl font-semibold  mt-7">
              Email Verification
            </h1>
          </div>
          {/* Loading State */}
          {status === "loading" && (
            <div className="w-full mt-12 text-center flex flex-col items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 ">Verifying your email...</p>
            </div>
          )}

          {/* Pending State - Email sent, waiting for verification */}
          {status === "pending" && (
            <div className="w-full mt-6 text-center flex flex-col justify-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-accent">
                <Mail className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="mt-4 text-lg font-medium ">Check Your Email</h3>
              <p className="mt-2 text-sm text-muted-foreground">{message}</p>

              {/* Resend Section */}
              <div className="mt-6">
                <Button
                  onClick={handleResendVerification}
                  disabled={isResending}
                  className="w-full"
                >
                  {isResending ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Sending...
                    </>
                  ) : (
                    "Resend Verification Email"
                  )}
                </Button>

                {resendMessage && (
                  <p
                    className={`mt-2 text-sm ${
                      resendMessage.includes("sent")
                        ? "text-green-600"
                        : "text-destructive"
                    }`}
                  >
                    {resendMessage}
                  </p>
                )}
              </div>

              {/* Navigation Links */}
              <div className="mt-6 flex flex-col gap-2">
                <Link href="/auth/sign-in" className="w-full ">
                  <Button variant="outline" className="w-full">
                    Back to Sign In
                  </Button>
                </Link>
                <Link href="/" className="w-full ">
                  <Button variant="outline" className="w-full">
                    Go to Home
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {/* Success State */}
          {status === "success" && (
            <div className=" w-full mt-6 text-center flex flex-col  justify-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100">
                <CircleCheckBig className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="mt-4 text-lg font-medium">Email Verified!</h3>
              <p className="mt-2 text-sm text-muted-foreground">{message}</p>
              <div className="mt-6 flex flex-col gap-2">
                <Link href="/auth/sign-in" className="w-full">
                  <Button className="w-full">Sign In to Your Account</Button>
                </Link>
                <Link href="/" className="w-full ">
                  <Button variant="outline" className="w-full">
                    Go to Home
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {/* Error State */}
          {status === "error" && (
            <div className="w-full mt-6 text-center flex flex-col  justify-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                <X className="h-6 w-6 text-destructive" />
              </div>
              <h3 className="mt-4 text-lg font-medium ">Verification Failed</h3>
              <p className="mt-2 text-sm text-muted-foreground">{message}</p>

              {/* Resend Section */}
              {canResend && (
                <div className="mt-6">
                  <Button
                    onClick={handleResendVerification}
                    disabled={isResending}
                    className="w-full "
                  >
                    {isResending ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Sending...
                      </>
                    ) : (
                      "Resend Verification Email"
                    )}
                  </Button>

                  {resendMessage && (
                    <p
                      className={`mt-2 text-sm ${
                        resendMessage.includes("sent")
                          ? "text-green-600"
                          : "text-destructive"
                      }`}
                    >
                      {resendMessage}
                    </p>
                  )}
                </div>
              )}

              {/* Navigation Links */}

              <div className="mt-6 flex flex-col gap-2">
                <Link href="/auth/sign-up" className="w-full ">
                  <Button variant="outline" className="w-full">
                    Back to Sign Up
                  </Button>
                </Link>
                <Link href="/" className="w-full ">
                  <Button variant="outline" className="w-full">
                    Go to Home
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
    // </div>
  );
}
