import { test, expect } from 'bun:test';
import { Keypair, PublicKey, Transaction, LAMPORTS_PER_SOL, TransactionInstruction } from '@solana/web3.js';
import { LiteSVM } from 'litesvm';

test("CPI on PDAs test", () => {
    let svm = new LiteSVM();
    let user_account = Keypair.generate();
    let double_contract = PublicKey.unique();
    let cpi_contract = PublicKey.unique();

    svm.addProgramFromFile(double_contract, './solana_pda_cpi.so');
    svm.addProgramFromFile(cpi_contract, './pda_cpi_contract.so');

    svm.airdrop(user_account.publicKey, BigInt(LAMPORTS_PER_SOL));

    let [pda, bump] = PublicKey.findProgramAddressSync([Buffer.from("data_account"), user_account.publicKey.toBuffer()] ,cpi_contract);

    let ixs = new TransactionInstruction({
      programId: cpi_contract,
      keys: [
        { pubkey: pda, isSigner: false, isWritable: true },
        { pubkey: user_account.publicKey, isSigner: true, isWritable: false },
        { pubkey: double_contract, isSigner: false, isWritable: false },
      ],
      data: Buffer.from(""),
    });

    let transaction = new Transaction().add(ixs);
    transaction.feePayer = user_account.publicKey;
    transaction.recentBlockhash = svm.latestBlockhash();
    transaction.sign(user_account);
    svm.sendTransaction(transaction);

    let result = svm.getAccount(pda);
    expect(result).toBeDefined();
});