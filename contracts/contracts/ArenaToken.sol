// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// ERC-20 token used as the trading asset inside the arena.
// Minted once at deploy; TradingArena holds the liquidity pool share.
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract ArenaToken is ERC20, Ownable {
    constructor(uint256 initialSupply) ERC20("ArenaToken", "ARENA") Ownable(msg.sender) {
        _mint(msg.sender, initialSupply);
    }

    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
}
