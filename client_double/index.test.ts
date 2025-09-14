import { LiteSVM } from 'litesvm';
import { test, expect } from 'bun:test';
import { Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction, TransactionInstruction } from '@solana/web3.js';

test('Counter Test', async () => {
    const svm = new LiteSVM();
    // Payer that is YOU
    const payer = Keypair.generate();

    // Double Contract's keys
    const contractPubkey = PublicKey.unique();
    
    // New data account to send to the double contract
    const data_account = Keypair.generate();

    // Add contract to solana-virtual-machine with the keys
    svm.addProgramFromFile(contractPubkey, './solana_pda_cpi.so');

    // Airdrop yourself some SOL
    svm.airdrop(payer.publicKey, BigInt(LAMPORTS_PER_SOL));

    // Check the latest blockhash
    const latestBlockhash = svm.latestBlockhash();
    
    // Instructions to create a new data account
    const ixs = [
        SystemProgram.createAccount({
            fromPubkey: payer.publicKey,
            newAccountPubkey: data_account.publicKey,
            lamports: Number(svm.minimumBalanceForRentExemption(BigInt(4))),
            space: 4,
            programId: contractPubkey
        })
    ];

    // Make and send a transaction with recent blockhash
    const tx = new Transaction();
    tx.recentBlockhash = latestBlockhash;
    tx.feePayer = payer.publicKey;
    tx.add(...ixs);
    tx.sign(payer, data_account);
    svm.sendTransaction(tx);

    // Check if the data account was created with some balance to store 4-byte/32-bit data
    const balanceAfter = svm.getBalance(data_account.publicKey);
    expect(balanceAfter).toBe(svm.minimumBalanceForRentExemption(BigInt(4)));

    // function to call the double contract on the solana-virtual-machine locally
    function double() {
        // Transaction to call the contract with the data account
        const ixs2 = new TransactionInstruction({
            keys: [
                {pubkey: data_account.publicKey, isSigner: true, isWritable: true},
            ],
            programId: contractPubkey,
            data: Buffer.from("")
        })
    
        // Make and send another transaction with recent blockhash
        svm.expireBlockhash();
        const tx2 = new Transaction();
        tx2.recentBlockhash = svm.latestBlockhash();
        tx2.feePayer = payer.publicKey;
        tx2.add (ixs2);
        tx2.sign(payer, data_account);
        svm.sendTransaction(tx2);
    }

    double();
    double();
    double();
    double();

    const newData = svm.getAccount(data_account.publicKey);
    expect(newData?.data[0]).toBe(8);
    expect(newData?.data[1]).toBe(0);
    expect(newData?.data[2]).toBe(0);
    expect(newData?.data[3]).toBe(0);
})