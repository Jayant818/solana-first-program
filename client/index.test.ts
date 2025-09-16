import {
  getCreateAccountInstruction,
  SystemInstruction,
} from "@solana-program/system";
import {
  AccountRole,
  airdropFactory,
  appendTransactionMessageInstructions,
  assertIsTransactionMessageWithinSizeLimit,
  createSolanaRpc,
  createSolanaRpcSubscriptions,
  createTransactionMessage,
  generateKeyPairSigner,
  getSignatureFromTransaction,
  getTransactionCodec,
  isInstructionForProgram,
  lamports,
  partiallySignTransactionMessageWithSigners,
  pipe,
  sendAndConfirmTransactionFactory,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransaction,
  signTransactionMessageWithSigners,
  singleTransactionPlan,
  type AccountMeta,
  type Address,
} from "@solana/kit";
import { expect, test } from "bun:test";
// import {
//   CounterInstruction,
//   ACCOUNT_DATA_SIZE,
//   CounterInstructionSchema,
// } from "./types";
import * as borsh from "borsh";
import bs58 from "bs58";
import { CounterAccount, DATA_ACCCOUNT_SIZE, schema } from "./types";

const programAddress =
  "2a19fq3S1QEKYTRFiMPNXVc9kjNxAhnsEpVuRvHnCMpB" as Address;

const rpc = createSolanaRpc("http://127.0.0.1:8899");
const rpcSubscriptions = createSolanaRpcSubscriptions("ws://127.0.0.1:8900");
const myAccount = await generateKeyPairSigner();
const dataAccount = await generateKeyPairSigner();
const airDropMethod = airdropFactory({ rpc, rpcSubscriptions });

console.log("data Account", dataAccount.address);

test("account initialization", async () => {
  const LAMPORTS_PER_SOL = 1_000_000_000n;

  await airDropMethod({
    lamports: lamports(2n * LAMPORTS_PER_SOL),
    commitment: "confirmed",
    recipientAddress: myAccount.address,
  });

  const minLamports = await rpc
    .getMinimumBalanceForRentExemption(BigInt(DATA_ACCCOUNT_SIZE))
    .send();

  const createAccountIx = getCreateAccountInstruction({
    lamports: minLamports,
    newAccount: dataAccount,
    payer: myAccount,
    programAddress: programAddress,
    space: BigInt(DATA_ACCCOUNT_SIZE),
  });

  const { value: Blockhash } = await rpc
    .getLatestBlockhash({
      commitment: "finalized",
    })
    .send();

  const tx = pipe(
    createTransactionMessage({ version: 0 }),
    (tx) => setTransactionMessageLifetimeUsingBlockhash(Blockhash, tx),
    (tx) => setTransactionMessageFeePayerSigner(myAccount, tx),
    (tx) => appendTransactionMessageInstructions([createAccountIx], tx)
  );

  assertIsTransactionMessageWithinSizeLimit(tx);

  const signedTx = await signTransactionMessageWithSigners(tx);

  const sendAndConfirmMethod = await sendAndConfirmTransactionFactory({
    rpc,
    rpcSubscriptions,
  });

  await sendAndConfirmMethod(signedTx, {
    commitment: "confirmed",
  });

  const txnSignature = await getSignatureFromTransaction(signedTx);

  console.log("txnSignature", txnSignature);

  // Get account info

  const accountInfo = await rpc.getAccountInfo(dataAccount.address).send();
  console.log("accountInfo", accountInfo);

  if (!accountInfo || !accountInfo.value || !accountInfo.value.data) {
    throw new Error("Account not found");
  }

  const rawBytes = bs58.decode(accountInfo.value.data);

  const counter = borsh.deserialize(schema, rawBytes) as CounterAccount;

  console.log("counter", counter.count);
  expect(counter.count).toBe(0);
});

test("counter does increment", async () => {
  // Send an instruction to the Program to increment the counter
  // Verify it

  const accounts: AccountMeta[] = [
    {
      address: dataAccount.address,
      role: AccountRole.WRITABLE_SIGNER,
    },
  ];

  const data = Buffer.from([0, 1, 0, 0, 0]);

  const myIx = {
    programAddress: programAddress,
    accounts,
    data,
  };

  const { value: Blockhash } = await rpc
    .getLatestBlockhash({
      commitment: "finalized",
    })
    .send();

  const tx = pipe(
    createTransactionMessage({ version: 0 }),
    (tx) => setTransactionMessageLifetimeUsingBlockhash(Blockhash, tx),
    (tx) => setTransactionMessageFeePayerSigner(myAccount, tx),
    (tx) => appendTransactionMessageInstructions([myIx], tx)
  );

  assertIsTransactionMessageWithinSizeLimit(tx);

  const partialSign = await partiallySignTransactionMessageWithSigners(tx);

  const signedTx = await signTransaction([dataAccount.keyPair], partialSign);

  const sendAndConfirmMethod = await sendAndConfirmTransactionFactory({
    rpc,
    rpcSubscriptions,
  });
  await sendAndConfirmMethod(signedTx, {
    commitment: "confirmed",
  });

  const txnSignature = await getSignatureFromTransaction(signedTx);
  console.log("txnSignature", txnSignature);

  const accountInfo = await rpc.getAccountInfo(dataAccount.address).send();
  console.log("accountInfo", accountInfo);

  if (!accountInfo || !accountInfo.value || !accountInfo.value.data) {
    throw new Error("Account not found");
  }

  const rawBytes = bs58.decode(accountInfo.value.data);

  console.log("rawBytes", rawBytes);

  const counter = borsh.deserialize(schema, rawBytes) as CounterAccount;

  console.log("counter", counter.count);

  expect(counter.count).toBe(1);
});
