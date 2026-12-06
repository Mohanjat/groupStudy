declare module "bcryptjs" {
  interface BcryptJs {
    compare(data: string | Buffer, encrypted: string): Promise<boolean>;
    hash(data: string | Buffer, saltOrRounds: string | number): Promise<string>;
  }

  const bcrypt: BcryptJs;
  export default bcrypt;
  export function compare(data: string | Buffer, encrypted: string): Promise<boolean>;
  export function hash(data: string | Buffer, saltOrRounds: string | number): Promise<string>;
}
