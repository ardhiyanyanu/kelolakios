import { QueryContent } from '@/components/query-content';
import { UserList } from '../components/user-list';
import { useUsers } from '../hooks/use-users';

export function UsersPage() {
  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <h1 className="text-2xl font-bold">Pengguna</h1>
      <QueryContent query={useUsers()}>
        {(users) => <UserList users={users} />}
      </QueryContent>
    </div>
  );
}
