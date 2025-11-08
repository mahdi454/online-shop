"use client";
import { Icons } from "@/components/Icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import { signUpSchema, SignUpInput } from "@/lib/api/validators";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MoveRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ZodError } from "zod";
export default function Page() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
  });
  const onSubmit = async ({ username, email, password }: SignUpInput) => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/v1/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      });

      // Parse response JSON
      const { success, data, message } = await res.json();
      console.log(success, data, message);
      if (!res.ok) {
        throw new Error(message || "Signup failed");
      }

      if (success) {
        toast.success(`Verification email sent to ${data?.user.email}.`);
        // Redirect to verify-email page with email parameter
        setTimeout(() => {
          router.push(`/auth/verify-email?email=${encodeURIComponent(email)}`);
        }, 1000);
      } else {
        toast.error(message);
        setIsLoading(false);
      }
    } catch (err: any) {
      if (err instanceof ZodError) {
        toast.error("Invalid input data.");
      } else {
        toast.error(err.message || "Something went wrong, please try again.");
      }
      setIsLoading(false);
    }
  };

  return (
    // <div className="fixed -top-8 left-0 h-screen w-full backdrop-blur-[2px] z-50">
    <div className=" w-full h-screen bg-muted shadow-xl md:absolute md:top-[50%] md:left-[50%] md:w-[820px] md:h-[560px] md:translate-x-[-50%] md:translate-y-[-50%] md:rounded-xl ">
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

        <div className="relative px-8 mx-auto w-full space-y-3 flex  flex-col mt-8">
          <div className="flex flex-col items-center  text-center gap-1 mb-1">
            <Icons.Logo2
              className="h-14 w-28 mr-2 fill-background dark:fill-foreground"
              viewBox="0 20 100 60"
            />
            <h1 className="text-xl font-bold ">Create an account</h1>
            <p className="flex items-center gap-2 mb-2">
              Already have an account?
              <Link
                href="auth/sign-in"
                className="flex items-center font-semibold tracking-wide gap-1 text-primary hover:underline"
              >
                Sign-in
                <MoveRight className=" h-5 w-5" />
              </Link>
            </p>
          </div>
          <div className="grid">
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="grid gap-1">
                <div className="space-y-1">
                  <Label htmlFor="username"> Username</Label>
                  <Input
                    {...register("username")}
                    type="username"
                    placeholder="username"
                    name="username"
                    disabled={isLoading}
                    className={cn({
                      "focus-visible:ring-destructive ": errors.username,
                    })}
                  />
                  {errors.username && (
                    <span className="text-sm text-destructive">
                      {errors.username?.message}
                    </span>
                  )}
                </div>
                <div className="space-y-1">
                  <Label htmlFor="email"> Email</Label>
                  <Input
                    {...register("email")}
                    type="email"
                    name="email"
                    placeholder="You@example.com"
                    disabled={isLoading}
                    className={cn({
                      "focus-visible:ring-destructive": errors.email,
                    })}
                  />
                  {errors.email && (
                    <span className="text-sm text-destructive">
                      {errors.email?.message}
                    </span>
                  )}
                </div>
                <div className="space-y-1 mb-4">
                  <Label htmlFor="password"> Password</Label>
                  <Input
                    {...register("password")}
                    type="password"
                    placeholder="Password"
                    disabled={isLoading}
                    className={cn({
                      "focus-visible:ring-destructive": errors.password,
                    })}
                  />
                  {errors.password && (
                    <span className="text-sm text-destructive">
                      {errors.password?.message}
                    </span>
                  )}
                </div>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    "Sign Up"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
