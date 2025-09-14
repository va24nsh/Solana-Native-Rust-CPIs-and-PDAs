import { test, expect } from 'bun:test';
import { LiteSVM } from 'litesvm';
import { SystemProgram, PublicKey, Keypair, Transaction, TransactionInstruction, LAMPORTS_PER_SOL } from '@solana/web3.js';

test("CPI test for data account to get to double contract", () => {
    let svm = new LiteSVM();
    let user_account = Keypair.generate();
    let data_account = Keypair.generate();
    let double_contract = PublicKey.unique();
    let cpi_contract = PublicKey.unique();

    svm.addProgramFromFile(double_contract, './double.so');
    svm.addProgramFromFile(cpi_contract, './cpi.so');

    svm.airdrop(user_account.publicKey, BigInt(LAMPORTS_PER_SOL));

    // To create a data account on chain
    let newDataAccountInstructions = SystemProgram.createAccount({
        fromPubkey: user_account.publicKey,
        newAccountPubkey: data_account.publicKey,
        lamports: Number(svm.minimumBalanceForRentExemption(BigInt(4))),
        space: 4,
        programId: double_contract,
    })
    let transaction_create_data_account = new Transaction().add(newDataAccountInstructions);
    transaction_create_data_account.recentBlockhash = svm.latestBlockhash();
    transaction_create_data_account.feePayer = user_account.publicKey;
    transaction_create_data_account.sign(user_account, data_account);
    svm.sendTransaction(transaction_create_data_account);

    // Pass the data accoun to the CPI contract the expect results
    let cpi_instructions = new TransactionInstruction({
      programId: cpi_contract,
      keys: [
        { pubkey: data_account.publicKey, isSigner: true, isWritable: true },
        { pubkey: double_contract, isSigner: false, isWritable: false },
      ],
      data: Buffer.from(""),
    });
    let transaction_cpi = new Transaction().add(cpi_instructions);
    transaction_cpi.feePayer = user_account.publicKey;
    svm.expireBlockhash();
    transaction_cpi.recentBlockhash = svm.latestBlockhash();
    transaction_cpi.sign(user_account, data_account);
    svm.sendTransaction(transaction_cpi);

    // Check the expected results
    const result = svm.getAccount(data_account.publicKey);
    expect(result?.data[0]).toBe(1);
    expect(result?.data[1]).toBe(0);
    expect(result?.data[2]).toBe(0);
    expect(result?.data[3]).toBe(0);
})