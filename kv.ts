import {
  hash as hashPromise,
  hashSync,
  compare as comparePromise,
  compareSync,
  genSaltSync,
} from "bcrypt";

const isRunningInDenoDeploy = (globalThis as any).Worker === undefined;

const hash: typeof hashPromise = isRunningInDenoDeploy ? (plaintext: string, salt: string | undefined = undefined) => new Promise((res) => res(hashSync(plaintext, salt))) : hashPromise;

const compare: typeof comparePromise = isRunningInDenoDeploy ? (plaintext: string, hash: string) => new Promise((res) => res(compareSync(plaintext, hash))) : comparePromise;

// https://coda.deno.dev/
const kv_coda = await Deno.openKv("https://api.deno.com/databases/bbfca219-8f52-419c-8475-7e306f6053f9/connect");

// https://vanaware.deno.dev/
const kv_vanaware = await Deno.openKv("https://api.deno.com/databases/379f3ee6-7efa-4068-93b8-1398dfc6f29d/connect");

// Arguments
// 0 => username
// 1 => senha
// 2 => email
// 3 => nome
// usage: deno task kv "username" "password" "email" "nome"
if (Deno.args[0]) {
  const salt = await genSaltSync(8);
  const hashedPassword = await hash(Deno.args[1], salt)
  const usuario = {
    username: Deno.args[0],
    hash: hashedPassword,
    email: Deno.args[2],
    nome: Deno.args[3],
  };
  console.log("usuario", usuario);
  console.log("kv_vanaware", await kv_vanaware.set(["usuario", usuario.username], usuario) );
  console.log("kv_coda", await kv_coda.set(["usuario", usuario.username], usuario) );
} else {
  const tabelas = JSON.parse(await Deno.readTextFile('./tabelas.json'));
  tabelas.forEach ( async (tabela) => {
      console.log("tabela", tabela);
      console.log("kv_vanaware", await kv_vanaware.set(["tabela", tabela.name], tabela) );
      console.log("kv_coda", await kv_coda.set(["tabela", tabela.name], tabela) );
    }
  )
}