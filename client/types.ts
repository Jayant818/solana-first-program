import * as borsh from "borsh";
// import type { EnumType } from "typescript";

class CounterAccount {
  count = 0;

  constructor({ count }: { count: number }) {
    this.count = count;
  }
}

const schema: borsh.Schema = { struct: { count: "u32" } };

const DATA_ACCCOUNT_SIZE = borsh.serialize(
  schema,
  new CounterAccount({ count: 0 })
).length;

export { CounterAccount, schema, DATA_ACCCOUNT_SIZE };
// enum CounterInstructionVariant {
//   Increment = 0,
//   Decrement = 1,
// }

// class Increment {
//   value: number;
//   variant = CounterInstructionVariant.Increment;

//   constructor(value: number) {
//     this.value = value;
//   }
// }

// class Decrement {
//   value: number;
//   variant = CounterInstructionVariant.Decrement;

//   constructor(value: number) {
//     this.value = value;
//   }
// }

// export const CounterInstructionSchema: EnumType = {
//   CounterInstructionVariant: [
//     {
//       struct: {
//         Increment: { value: "u8" },
//       },
//     },
//     {
//       struct: {
//         Decrement: { value: "u8" },
//       },
//     },
//   ],
// };

// export const ACCOUNT_DATA_SIZE = borsh.serialize(
//   CounterInstructionSchema,
//   new CounterInstruction(0, 0)
// ).length;

// export function incrementCounterInstruction(value: number) {
//   const instruction = new CounterInstruction(
//     CounterInstructionVariant.Increment,
//     value
//   );
//   return borsh.serialize(
//     CounterInstructionSchema as unknown as borsh.Schema,
//     instruction
//   );
// }

// export function decrementCounterInstruction(value: number) {
//   const instruction = new CounterInstruction(
//     CounterInstructionVariant.Decrement,
//     value
//   );
//   return borsh.serialize(
//     CounterInstructionSchema as unknown as borsh.Schema,
//     instruction
//   );
// }
