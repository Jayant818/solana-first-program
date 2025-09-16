use borsh::{BorshDeserialize,BorshSerialize};
use solana_program::{
    // function to fetching next account from input account - next_account_info
    // AccounInfo - struct that rep what an input account look like
    account_info::{AccountInfo,next_account_info},
    // ProgramResult - Return type of main function 
    entrypoint::ProgramResult,
    // msg- equivalent of println
    msg,
    // Pubkey - struct rep a Public key
    pubkey::Pubkey,
    // macro used to define the entry point
    entrypoint
};

entrypoint!(process_instruction);

// Defining the state
#[derive(BorshDeserialize,BorshSerialize)]
struct Counter{
    count:u32
}

// Defining the instruction state
#[derive(BorshDeserialize,BorshSerialize)]

enum CountInstruction{
    Increment(u32),
    Decrement(u32),
}




pub fn process_instruction(
    // Address of the program 
    _program_id: &Pubkey,
    // Array of input addresses, this array should have all the addresses the user is going to interact with when they are calling this function
    accounts:&[AccountInfo],
    // Array of bytes - that eventually will be deserialized into a struct, it contains instructions like what to do 
    instruction_data: &[u8]
)->ProgramResult{
    // Here we are getting the data account 
    let account = next_account_info(&mut accounts.iter());

    // This means same as ?, also ? works only in the function that return a result
    let account_data = match account {
        Ok(data)=>data,
        Err(err)=> return Err(err)
    };

    let mut counter = Counter::try_from_slice(&account_data.data.borrow())?;

    let counter_instruction = CountInstruction::try_from_slice(instruction_data)?;

    match counter_instruction {
       CountInstruction::Decrement(amount)=>{
        counter.count -=amount;
       }
       CountInstruction::Increment(amount)=>{
        counter.count +=amount;
       }
    }

    counter.serialize(&mut *account_data.data.borrow_mut())?;

    msg!("Counter Updated to {counter.count}");

    Ok(())


}

