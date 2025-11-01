'use client';

import type { PropsWithChildren } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  BookUser,
  Settings,
  BarChart3,
  Users,
  LogOut,
  UserCog,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarInset,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useIsMobile } from '@/hooks/use-mobile';
import { useAuth, UserRole } from '@/hooks/use-auth';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { notifications } from '@/lib/mock-data';
import { Separator } from '@/components/ui/separator';

function AppLogo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold font-headline">
      <BookUser className="h-6 w-6 text-primary" />
      <span className="">Institute Connect</span>
    </Link>
  );
}

const navItems = {
    [UserRole.STUDENT]: [
        { href: '/dashboard/student', label: 'Student Feed', icon: Users },
    ],
    [UserRole.ADMIN]: [
        { href: '/dashboard/admin', label: 'Admin Dashboard', icon: BarChart3 },
        { href: '/dashboard/admin/users', label: 'User Management', icon: UserCog },
    ],
};

export default function DashboardLayout({ children }: PropsWithChildren) {
    const pathname = usePathname();
    const isMobile = useIsMobile();
    const { user, logout, loading } = useAuth();

    if (loading) {
        return <div>Loading...</div>;
    }
    
    if (!user) {
        return null; // Or a redirect component
    }

    const availableNavItems = navItems[user.role] || [];
    const allNavItemsForTitle = [...(navItems[UserRole.STUDENT] || []), ...(navItems[UserRole.ADMIN] || [])];
    let pageTitle = allNavItemsForTitle.find(item => pathname.startsWith(item.href))?.label ?? 'Dashboard';
    if (pathname === '/dashboard/settings') {
        pageTitle = 'Settings';
    }


  return (
    <SidebarProvider>
      <Sidebar variant={isMobile ? 'sidebar' : 'inset'} collapsible="icon">
        <SidebarHeader>
          <AppLogo />
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {availableNavItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={pathname.startsWith(item.href)} tooltip={item.label}>
                        <Link href={item.href}>
                            <item.icon />
                            <span>{item.label}</span>
                        </Link>
                    </SidebarMenuButton>
                </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname === '/dashboard/settings'} tooltip="Settings">
                    <Link href="/dashboard/settings">
                        <Settings />
                        <span>Settings</span>
                    </Link>
                </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 items-center gap-4 border-b bg-card px-4 lg:h-[60px] lg:px-6 sticky top-0 z-30">
          <SidebarTrigger />
          <div className="w-full flex-1">
            <h1 className="text-lg font-semibold md:text-2xl font-headline">{pageTitle}</h1>
          </div>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full relative">
                <Bell className="h-5 w-5" />
                <span className="sr-only">Toggle notifications</span>
                {notifications.length > 0 && (
                    <span className="absolute top-0 right-0 h-2 w-2 rounded-full bg-primary" />
                )}
              </Button>
            </SheetTrigger>
            <SheetContent>
                <SheetHeader>
                    <SheetTitle>Notifications</SheetTitle>
                </SheetHeader>
                <div className="mt-4 space-y-4">
                    {notifications.map((notification, index) => (
                        <div key={notification.id} className="grid gap-2">
                           <div className='flex items-start gap-3'>
                                <Avatar className="h-8 w-8 border mt-1">
                                    <AvatarImage src={notification.author.avatarUrl} alt={notification.author.name} />
                                    <AvatarFallback>{notification.author.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="text-sm"><span className="font-medium">{notification.author.name}</span> {notification.text}</p>
                                    <p className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(notification.timestamp), { addSuffix: true })}</p>
                                </div>
                           </div>
                           {index < notifications.length - 1 && <Separator className="mt-2" />}
                        </div>
                    ))}
                </div>
            </SheetContent>
          </Sheet>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full">
                <Avatar className="h-8 w-8 border">
                  <AvatarImage src={user?.avatarUrl} alt={user?.name} />
                  <AvatarFallback>{user?.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <span className="sr-only">Toggle user menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>{user?.name}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings">Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Logout</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-background">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
