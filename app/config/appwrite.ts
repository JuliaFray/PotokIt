import { Account, Client, Databases, Storage, TablesDB } from 'appwrite';
import { APP_WRITE_ID, APP_WRITE_URL } from '../../app.constants';
export const client = new Client();

client.setEndpoint(APP_WRITE_URL).setProject(APP_WRITE_ID);

export const account = new Account(client);
export { ID } from 'appwrite';
export const DB = new Databases(client);
// export const TABLE = new TablesDB(client);
// export const storage = new Storage(client);
