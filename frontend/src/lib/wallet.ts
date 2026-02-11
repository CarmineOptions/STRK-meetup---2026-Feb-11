import type { WalletState } from './types';

declare global {
  interface Window {
    starknet?: any;
    starknet_braavos?: any;
    starknet_ready?: any;
  }
}

type ConnectorDef = {
  key: 'ready' | 'braavos';
  label: string;
  detect: () => any;
};

const CONNECTORS: ConnectorDef[] = [
  {
    key: 'ready',
    label: 'Ready',
    detect: () => window.starknet_ready || guessInjected('ready')
  },
  {
    key: 'braavos',
    label: 'Braavos',
    detect: () => window.starknet_braavos || guessInjected('braavos')
  }
];

function guessInjected(name: string): any {
  const injected = window.starknet;
  if (!injected) {
    return null;
  }
  const id = String(injected.id || injected.name || '').toLowerCase();
  if (id.includes(name)) {
    return injected;
  }
  return null;
}

export function getAvailableConnectors() {
  return CONNECTORS.map((c) => ({ key: c.key, label: c.label, available: Boolean(c.detect()) }));
}

export async function connectWallet(connectorKey: 'ready' | 'braavos'): Promise<WalletState> {
  const connector = CONNECTORS.find((c) => c.key === connectorKey);
  if (!connector) {
    throw new Error('Unsupported connector');
  }

  const wallet = connector.detect();
  if (!wallet) {
    throw new Error(`${connector.label} wallet is not detected in browser`);
  }

  if (typeof wallet.enable === 'function') {
    await wallet.enable();
  } else if (typeof wallet.request === 'function') {
    await wallet.request({ type: 'wallet_requestAccounts' });
  }

  const account = wallet.account || wallet;
  const provider = account?.provider || wallet.provider || wallet;
  const address = String(wallet.selectedAddress || account?.address || '').toLowerCase();
  const chainId = String(wallet.chainId || (await provider.getChainId?.()) || 'unknown');

  if (!address) {
    throw new Error('Wallet connected but no account address found');
  }

  return {
    connectorName: connector.label,
    address,
    chainId,
    account,
    provider
  };
}

export async function disconnectWallet(state: WalletState): Promise<void> {
  if (!state) {
    return;
  }
  const wallet = window.starknet_braavos || window.starknet_ready || window.starknet;
  if (wallet?.disconnect) {
    await wallet.disconnect();
  }
}
