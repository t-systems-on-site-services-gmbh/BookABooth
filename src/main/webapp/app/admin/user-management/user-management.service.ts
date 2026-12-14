import axios from 'axios';
import buildPaginationQueryOpts from '@/shared/sort/sorts';
import { type IUser } from '@/shared/model/user.model';

export default class UserManagementService {
  public get(login: string): Promise<any> {
    return axios.get(`api/admin/users/${login}`);
  }

  public create(user: IUser): Promise<any> {
    return axios.post('api/admin/users', user);
  }

  public update(user: IUser): Promise<any> {
    return axios.put('api/admin/users', user);
  }

  public remove(login: string): Promise<any> {
    return axios.delete(`api/admin/users/${login}`);
  }

  public retrieve(request?: any): Promise<any> {
    return axios.get(`api/admin/users?${buildPaginationQueryOpts(request)}`);
  }

  public async retrieveAll(): Promise<IUser[]> {
    const users: IUser[] = [];
    for (let page = 0; ; page++) {
      const response = await this.retrieve({ sort: ['id,asc'], page, size: 200 });
      users.push(...response.data);
      if (!response.data.length || users.length >= Number(response.headers['x-total-count'])) {
        return users;
      }
    }
  }

  public retrieveAuthorities(): Promise<any> {
    return axios.get('api/authorities').then(response => {
      response.data = response.data.map(authority => authority.name);
      return response;
    });
  }
}
