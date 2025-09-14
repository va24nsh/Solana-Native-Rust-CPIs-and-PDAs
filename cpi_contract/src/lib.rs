use solana_program::{
    entrypoint::{ProgramResult},
    entrypoint,
    account_info::{AccountInfo, next_account_info},
    pubkey::Pubkey,
    instruction::{Instruction, AccountMeta},
    program::invoke
};

entrypoint!(process_instruction);

fn process_instruction(
    _program_id: &Pubkey,
    accounts: &[AccountInfo],
    instruction_data: &[u8]
) -> ProgramResult {
    let mut accounts_iter = &mut accounts.iter();
    let data_account = next_account_info(&mut accounts_iter)?;
    let program_account = next_account_info(&mut accounts_iter)?;

    let ixs = Instruction {
        program_id: *program_account.key,
        accounts: vec![AccountMeta::new(*data_account.key, true)],
        data: instruction_data.to_vec()
    };

    invoke(
        &ixs,
        &[data_account.clone()]
    )?;

    ProgramResult::Ok(())
}