import axios from 'axios';
import { type ICompany } from '@/shared/model/company.model';

const baseApiUrl = 'api/users';

export interface BoothUserDetails {
  id: number;
  phone?: string;
  company?: ICompany | null;
}

export default class UserService {
  public retrieveBoothUsers() {
    return axios.get<BoothUserDetails[]>('api/booth-users');
  }

  public createBoothUser(userId: number, phone: string, companyId: number | null) {
    return axios.post<BoothUserDetails>('api/booth-users', {
      user: { id: userId },
      phone: phone || null,
      company: companyId === null ? null : { id: companyId },
    });
  }

  public async updateBoothUserContact(id: number, phone: string, companyId: number | null) {
    const { data } = await axios.get<BoothUserDetails>(`api/booth-users/${id}`);
    return axios.put(`api/booth-users/${id}`, {
      ...data,
      phone: phone || null,
      company: companyId === null ? null : { id: companyId },
    });
  }

  public retrieve(): Promise<any> {
    return new Promise<any>((resolve, reject) => {
      axios
        .get(baseApiUrl)
        .then(res => {
          resolve(res);
        })
        .catch(err => {
          reject(err);
        });
    });
  }
}
