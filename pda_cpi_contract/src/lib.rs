use solana_program::{
    account_info::{next_account_info, AccountInfo}, 
    entrypoint::{ProgramResult},
    entrypoint, 
    instruction::{AccountMeta, Instruction}, 
    program::invoke_signed, 
    pubkey::Pubkey,
    system_instruction,
    sysvar::{rent::Rent, Sysvar}
};

entrypoint!(process_instruction);

fn process_instruction(
    program_id: &Pubkey,
    accounts: &[AccountInfo],
    instruction_data: &[u8]
) -> ProgramResult {
    let mut accounts_iter = &mut accounts.iter();
    let pda_account = next_account_info(&mut accounts_iter)?;
    let user_account = next_account_info(&mut accounts_iter)?;
    let double_contract_account = next_account_info(&mut accounts_iter)?;

    let pda_seeds = &[b"data_account", user_account.key.as_ref()];

    // First create account
    let rent = Rent::get()?;
    let lamports = rent.minimum_balance(4);
    let create_pda_ix = system_instruction::create_account(
        user_account.key,
        pda_account.key,
        lamports,
        4, // space
        program_id,
    );

    invoke_signed(&create_pda_ix, &[user_account.clone(), pda_account.clone()], &[pda_seeds])?;

    // Then CPI to double contract
    let instructions_pda = Instruction {
        program_id: *double_contract_account.key,
        accounts: vec![AccountMeta::new(*pda_account.key, true)],
        data: instruction_data.to_vec()
    };

    invoke_signed(&instructions_pda, &[pda_account.clone()], &[pda_seeds])?;

    ProgramResult::Ok(())
}