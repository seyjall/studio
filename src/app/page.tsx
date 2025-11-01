"use client";

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { useAuth, UserRole } from '@/hooks/use-auth';

const GoogleIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg role="img" viewBox="0 0 24 24" {...props} xmlns="http://www.w3.org/2000/svg"><path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-5.107 2.4-4.32 0-7.787-3.573-7.787-7.92s3.467-7.92 7.787-7.92c2.4 0 3.973 1.027 4.853 1.867l2.64-2.587C18.427 3.04 15.947 2 12.48 2 7.1 2 3.04 6.133 3.04 11.4s4.06 9.4 9.44 9.4c2.827 0 5.107-.907 6.827-2.613 1.76-1.707 2.64-4.053 2.64-6.613 0-.64-.053-1.227-.16-1.787H12.48z" fill="currentColor"/></svg>
);

export default function LoginPage() {
  const loginImage = PlaceHolderImages.find(p => p.id === 'login-hero');
  const { login } = useAuth();
  const router = useRouter();

  const handleLogin = (role: UserRole) => {
    login(role);
    if (role === UserRole.ADMIN) {
      router.push('/dashboard/admin');
    } else {
      router.push('/dashboard/student');
    }
  };

  return (
    <div className="w-full lg:grid lg:min-h-screen lg:grid-cols-2 xl:min-h-screen">
      <div className="flex items-center justify-center py-12">
        <div className="mx-auto grid w-[350px] gap-6">
          <div className="grid gap-2 text-center">
            <h1 className="text-3xl font-bold font-headline">Institute Connect</h1>
            <p className="text-balance text-muted-foreground">
              Sign in to access announcements, resources, and more.
            </p>
          </div>
          <div className="grid gap-4">
            <Button variant="outline" className="w-full">
              <GoogleIcon className="mr-2 h-4 w-4" />
              Sign in with Google
            </Button>
          </div>
          <div className="mt-4 text-center text-sm">
            <p className="text-muted-foreground mb-2">For demonstration purposes:</p>
            <div className="flex gap-4 justify-center">
              <Button variant="link" onClick={() => handleLogin(UserRole.STUDENT)}>
                Login as Student
              </Button>
              <Button variant="link" onClick={() => handleLogin(UserRole.ADMIN)}>
                Login as Admin
              </Button>
            </div>
          </div>
        </div>
      </div>
      <div className="hidden bg-muted lg:block">
        {loginImage && (
          <Image
            src={loginImage.imageUrl}
            alt={loginImage.description}
            data-ai-hint={loginImage.imageHint}
            width={1200}
            height={1800}
            className="h-full w-full object-cover"
            priority
          />
        )}
      </div>
    </div>
  );
}
