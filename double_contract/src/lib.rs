use borsh::{BorshDeserialize, BorshSerialize};
use solana_program::{
    account_info::{AccountInfo, next_account_info},
    entrypoint::ProgramResult,
    entrypoint,
    pubkey::Pubkey,
    program_error::ProgramError
};

#[derive(BorshDeserialize, BorshSerialize)]
struct CounterState {
    count: u32
}

entrypoint!(process_instruction);

fn process_instruction(
    _program_id: &Pubkey,
    accounts: &[AccountInfo],
    _instruction_data: &[u8]
) -> ProgramResult {
    let mut account_iterable = &mut accounts.iter();
    let data_account = next_account_info(&mut account_iterable)?;

    if !data_account.is_signer {
        return Err(ProgramError::MissingRequiredSignature);
    }

    let mut counter = CounterState::try_from_slice(&data_account.data.borrow())?;

    if counter.count == 0 {
        counter.count = 1;
    } else {
        counter.count *= 2;
    }

    counter.serialize(&mut *data_account.data.borrow_mut())?;

    ProgramResult::Ok(())

}

