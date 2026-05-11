// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// Minimal constant-product AMM (x*y=k) for ARENA/STT (native) pairs.
// Agents call buy() / sell() through their AgentVault.
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract TradingArena is Ownable, ReentrancyGuard {
    IERC20 public immutable token;

    uint256 public reserveToken;
    uint256 public reserveNative;

    uint256 public constant FEE_BPS = 30; // 0.3%

    event Swap(
        address indexed trader,
        bool    indexed buyToken,
        uint256 amountIn,
        uint256 amountOut,
        uint256 reserveTokenAfter,
        uint256 reserveNativeAfter
    );
    event LiquidityAdded(address indexed provider, uint256 tokenAmt, uint256 nativeAmt);

    constructor(address _token) Ownable(msg.sender) {
        token = IERC20(_token);
    }

    // ── Liquidity ─────────────────────────────────────────────────────────────

    function addLiquidity(uint256 tokenAmount) external payable onlyOwner {
        require(msg.value > 0 && tokenAmount > 0, "zero amounts");
        token.transferFrom(msg.sender, address(this), tokenAmount);
        reserveToken  += tokenAmount;
        reserveNative += msg.value;
        emit LiquidityAdded(msg.sender, tokenAmount, msg.value);
    }

    // ── Swaps ─────────────────────────────────────────────────────────────────

    /// @notice Buy ARENA tokens with native STT.
    function buy() external payable nonReentrant returns (uint256 tokenOut) {
        require(msg.value > 0, "send native");
        tokenOut = _getAmountOut(msg.value, reserveNative, reserveToken);
        reserveNative += msg.value;
        reserveToken  -= tokenOut;
        token.transfer(msg.sender, tokenOut);
        emit Swap(msg.sender, true, msg.value, tokenOut, reserveToken, reserveNative);
    }

    /// @notice Sell ARENA tokens for native STT.
    function sell(uint256 tokenIn) external nonReentrant returns (uint256 nativeOut) {
        require(tokenIn > 0, "zero tokens");
        token.transferFrom(msg.sender, address(this), tokenIn);
        nativeOut = _getAmountOut(tokenIn, reserveToken, reserveNative);
        reserveToken  += tokenIn;
        reserveNative -= nativeOut;
        (bool ok,) = msg.sender.call{value: nativeOut}("");
        require(ok, "transfer failed");
        emit Swap(msg.sender, false, tokenIn, nativeOut, reserveToken, reserveNative);
    }

    function getPrice() external view returns (uint256 nativePerToken) {
        if (reserveToken == 0) return 0;
        // Returns how many wei per 1e18 token units
        return (reserveNative * 1e18) / reserveToken;
    }

    // ── Internal ──────────────────────────────────────────────────────────────

    function _getAmountOut(
        uint256 amountIn,
        uint256 reserveIn,
        uint256 reserveOut
    ) internal pure returns (uint256) {
        uint256 amountInWithFee = amountIn * (10000 - FEE_BPS);
        uint256 numerator       = amountInWithFee * reserveOut;
        uint256 denominator     = reserveIn * 10000 + amountInWithFee;
        return numerator / denominator;
    }

    receive() external payable {}
}
