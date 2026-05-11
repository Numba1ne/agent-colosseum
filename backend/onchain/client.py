"""
Web3 client wrapping all on-chain calls needed by the agent loop.
ABIs are loaded from backend/abis/ after contract deployment.
"""
import json
import os
from pathlib import Path

from web3 import Web3
from web3.middleware import ExtraDataToPOAMiddleware

ABI_DIR = Path(__file__).parent.parent / "abis"


def _load_abi(name: str) -> list:
    path = ABI_DIR / f"{name}.json"
    if not path.exists():
        raise FileNotFoundError(f"ABI not found: {path}. Run 'npm run compile' in contracts/ first.")
    with open(path) as f:
        data = json.load(f)
    return data.get("abi", data)  # handle both raw ABI arrays and artifact JSON


class ArenaClient:
    def __init__(self):
        rpc = os.environ["RPC_URL"]
        self.w3 = Web3(Web3.HTTPProvider(rpc))
        self.w3.middleware_onion.inject(ExtraDataToPOAMiddleware, layer=0)
        assert self.w3.is_connected(), f"Cannot connect to RPC: {rpc}"

        self.token  = self.w3.eth.contract(
            address=Web3.to_checksum_address(os.environ["ARENA_TOKEN_ADDRESS"]),
            abi=_load_abi("ArenaToken"),
        )
        self.arena  = self.w3.eth.contract(
            address=Web3.to_checksum_address(os.environ["TRADING_ARENA_ADDRESS"]),
            abi=_load_abi("TradingArena"),
        )
        self.leaderboard = self.w3.eth.contract(
            address=Web3.to_checksum_address(os.environ["LEADERBOARD_ADDRESS"]),
            abi=_load_abi("Leaderboard"),
        )
        self._vault_abi = _load_abi("AgentVault")

    def _vault(self, address: str):
        return self.w3.eth.contract(
            address=Web3.to_checksum_address(address),
            abi=self._vault_abi,
        )

    # ── Reads ─────────────────────────────────────────────────────────────────

    def get_price(self) -> float:
        raw = self.arena.functions.getPrice().call()
        return raw / 1e18

    def get_token_balance(self, vault_address: str) -> float:
        raw = self.token.functions.balanceOf(Web3.to_checksum_address(vault_address)).call()
        return raw / 1e18

    def get_native_balance(self, vault_address: str) -> float:
        raw = self.w3.eth.get_balance(Web3.to_checksum_address(vault_address))
        return raw / 1e18

    def get_leaderboard(self) -> list[dict]:
        scores = self.leaderboard.functions.getRanked().call()
        return [
            {
                "agentId":    s[0],
                "pnl":        s[1] / 1e18,
                "tradeCount": s[2],
                "updatedAt":  s[3],
            }
            for s in scores
        ]

    # ── Writes ────────────────────────────────────────────────────────────────

    def _send_tx(self, fn, private_key: str, value_wei: int = 0) -> str:
        account  = self.w3.eth.account.from_key(private_key)
        nonce    = self.w3.eth.get_transaction_count(account.address)
        gas_est  = fn.estimate_gas({"from": account.address, "value": value_wei})
        tx       = fn.build_transaction({
            "from":     account.address,
            "nonce":    nonce,
            "gas":      int(gas_est * 1.2),
            "gasPrice": self.w3.eth.gas_price,
            "value":    value_wei,
            "chainId":  int(os.environ.get("CHAIN_ID", 50312)),
        })
        signed   = self.w3.eth.account.sign_transaction(tx, private_key)
        tx_hash  = self.w3.eth.send_raw_transaction(signed.raw_transaction)
        receipt  = self.w3.eth.wait_for_transaction_receipt(tx_hash, timeout=60)
        if receipt.status != 1:
            raise RuntimeError(f"TX reverted: {tx_hash.hex()}")
        return tx_hash.hex()

    def execute_buy(self, vault_address: str, private_key: str, native_amount: float) -> str:
        vault     = self._vault(vault_address)
        value_wei = self.w3.to_wei(native_amount, "ether")
        return self._send_tx(vault.functions.executeBuy(), private_key, value_wei)

    def execute_sell(self, vault_address: str, private_key: str, token_amount: float) -> str:
        vault      = self._vault(vault_address)
        amount_wei = self.w3.to_wei(token_amount, "ether")
        return self._send_tx(vault.functions.executeSell(amount_wei), private_key)

    def update_leaderboard(self, deployer_key: str, agent_id: int, pnl: float, trade_count: int) -> str:
        pnl_wei = int(pnl * 1e18)
        return self._send_tx(
            self.leaderboard.functions.updateScore(agent_id, pnl_wei, trade_count),
            deployer_key,
        )
