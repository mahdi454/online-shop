"use client";
import { Icons } from "@/components/Icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { signInSchema, SignInInput } from "@/lib/api/validators";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MoveRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ZodError } from "zod";

export default function Page() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");
  const [isLoading, setIsLoading] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
  });

  const LoginForm = async (values: SignInInput) => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/v1/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: values.email,
          password: values.password,
        }),
      });

      // Parse response JSON
      const response = await res.json();
      const { success, message, error } = response;

      if (!res.ok || !success) {
        throw new Error(message || error || "Sign in failed");
      }

      if (success) {
        toast.success(message || "Logged in successfully");
        // Redirect to callbackUrl if exists, otherwise to home
        setTimeout(() => {
          if (callbackUrl && callbackUrl.includes("checkout")) {
            router.push("/checkout");
          } else if (callbackUrl) {
            router.push(callbackUrl);
          } else {
            router.push("/");
          }
        }, 1000);
      } else {
        toast.error(message || error || "Sign in failed");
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
        <div className="container relative  flex justify-center px-8 mt-8 ">
          <div className="mx-auto w-full space-y-4 flex  flex-col ">
            <div className="flex flex-col items-center  text-center gap-1 mb-1">
              <Icons.Logo2
                className="h-14 w-28 mr-2 fill-background dark:fill-foreground"
                viewBox="0 20 100 60"
              />
              <h1 className="text-xl font-bold  ">Sign in to your account</h1>
              <p className="flex items-center gap-2 mb-2">
                Don&apos;t have an account?
                <Link
                  href="/auth/sign-up"
                  className="flex items-center font-semibold tracking-wide gap-1 text-primary hover:underline"
                >
                  {" "}
                  Create One
                  <MoveRight className=" h-5 w-5" />
                </Link>
              </p>
            </div>
            <div className="grid gap-6">
              <form onSubmit={handleSubmit(LoginForm)}>
                <div className="grid gap-1">
                  <div className="space-y-1">
                    <Label htmlFor="email"> Email</Label>
                    <Input
                      {...register("email")}
                      type="email"
                      placeholder="You@example.com"
                      disabled={isLoading}
                      className={cn({
                        "focus-visible:ring-destructive mt-1": errors.email,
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
                        "focus-visible:ring-destructive ": errors.password,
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
                        Signing in...
                      </>
                    ) : (
                      "Sign In"
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
