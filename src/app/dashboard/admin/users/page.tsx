
"use client";

import { collection, doc, orderBy, query, updateDoc } from 'firebase/firestore';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import type { AppUser } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from '@/components/ui/button';
import { MoreHorizontal } from 'lucide-react';
import { useState } from 'react';


export default function UserManagementPage() {
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const [updatingUsers, setUpdatingUsers] = useState<string[]>([]);
  
  const usersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'users'), orderBy('createdAt', 'desc'));
  }, [firestore]);

  const { data: users, isLoading } = useCollection<AppUser>(usersQuery);

  const handleRoleChange = async (uid: string, newRole: 'admin' | 'student') => {
    if (!firestore) return;
    setUpdatingUsers(prev => [...prev, uid]);
    try {
      const userRef = doc(firestore, 'users', uid);
      await updateDoc(userRef, { role: newRole });
      toast({
        title: 'Success!',
        description: `User role has been updated to ${newRole}.`
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error updating role',
        description: error.message
      });
    } finally {
      setUpdatingUsers(prev => prev.filter(id => id !== uid));
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>User Management</CardTitle>
        <CardDescription>
          View and manage all registered users in the system.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center">
                  Loading users...
                </TableCell>
              </TableRow>
            )}
            {!isLoading && users?.length === 0 && (
                <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                        No users found.
                    </TableCell>
                </TableRow>
            )}
            {users?.map((user) => (
              <TableRow key={user.uid}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={user.avatarUrl} alt={user.name} />
                      <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="font-medium">{user.name}</div>
                  </div>
                </TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>
                  <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                    {user.role}
                  </Badge>
                </TableCell>
                <TableCell>
                   <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button aria-haspopup="true" size="icon" variant="ghost">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Toggle menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      {user.role === 'student' && (
                        <DropdownMenuItem onClick={() => handleRoleChange(user.uid, 'admin')} disabled={updatingUsers.includes(user.uid)}>
                            {updatingUsers.includes(user.uid) ? 'Promoting...' : 'Promote to Admin'}
                        </DropdownMenuItem>
                      )}
                       {user.role === 'admin' && (
                        <DropdownMenuItem onClick={() => handleRoleChange(user.uid, 'student')} disabled={updatingUsers.includes(user.uid)}>
                             {updatingUsers.includes(user.uid) ? 'Demoting...' : 'Demote to Student'}
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
