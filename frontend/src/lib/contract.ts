import { CallData, hash } from 'starknet';

export const CONTRACT_ADDRESS = (import.meta.env.VITE_GAME_CONTRACT_ADDRESS || '').toLowerCase();
export const ADMIN_ADDRESS = (import.meta.env.VITE_ADMIN_ADDRESS || '').toLowerCase();

export function assertContractAddress() {
  if (!CONTRACT_ADDRESS) {
    throw new Error('Missing VITE_GAME_CONTRACT_ADDRESS in frontend/.env');
  }
}

export function selector(name: string) {
  return hash.getSelectorFromName(name);
}

export async function call(provider: any, entrypoint: string, calldata: any[] = []) {
  assertContractAddress();
  return provider.callContract({
    contractAddress: CONTRACT_ADDRESS,
    entrypoint,
    calldata: CallData.compile(calldata)
  });
}

export async function execute(account: any, entrypoint: string, calldata: any[] = []) {
  assertContractAddress();
  if (!account?.execute) {
    throw new Error('Wallet account is not available for tx execution');
  }

  const tx = await account.execute({
    contractAddress: CONTRACT_ADDRESS,
    entrypoint,
    calldata: CallData.compile(calldata)
  });
  return tx;
}

export function toBool(value: string | bigint | number) {
  return BigInt(value) === 1n;
}

export function toAddress(value: string | bigint) {
  const hex = BigInt(value).toString(16);
  return `0x${hex}`.toLowerCase();
}
