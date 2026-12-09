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
