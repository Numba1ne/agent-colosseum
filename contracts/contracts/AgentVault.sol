// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// Per-agent treasury. The Python backend calls executeBuy / executeSell
// through the agent's EOA (owner). Tracks PnL for leaderboard scoring.
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface ITradingArena {
    function buy()  external payable returns (uint256);
    function sell(uint256 tokenIn) external returns (uint256);
}

contract AgentVault is Ownable, ReentrancyGuard {
    IERC20        public immutable token;
    ITradingArena public immutable arena;

    uint256 public totalBought;
    uint256 public totalSold;
    uint256 public tradeCount;

    event BuyExecuted(uint256 nativeIn, uint256 tokenOut);
    event SellExecuted(uint256 tokenIn, uint256 nativeOut);

    constructor(address _token, address _arena) Ownable(msg.sender) {
        token = IERC20(_token);
        arena = ITradingArena(_arena);
    }

    function executeBuy() external payable onlyOwner nonReentrant returns (uint256 tokenOut) {
        tokenOut = arena.buy{value: msg.value}();
        totalBought += tokenOut;
        tradeCount++;
        emit BuyExecuted(msg.value, tokenOut);
    }

    function executeSell(uint256 tokenIn) external onlyOwner nonReentrant returns (uint256 nativeOut) {
        token.approve(address(arena), tokenIn);
        nativeOut = arena.sell(tokenIn);
        totalSold += tokenIn;
        tradeCount++;
        emit SellExecuted(tokenIn, nativeOut);
    }

    function tokenBalance() external view returns (uint256) {
        return token.balanceOf(address(this));
    }

    function nativeBalance() external view returns (uint256) {
        return address(this).balance;
    }

    receive() external payable {}
}
