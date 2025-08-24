import { BrowserProvider, Contract } from "ethers";
import contractMeta from "./contract.json";

export async function getProviderAndSigner() {
  if (!window.ethereum) throw new Error("MetaMask not found");
  const provider = new BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  return { provider, signer };
}

export async function getContract() {
  const { signer } = await getProviderAndSigner();
  const { abi, address } = contractMeta;
  return new Contract(address, abi, signer);
}