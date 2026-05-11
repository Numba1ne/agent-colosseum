// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// Stores PnL snapshots pushed by the backend after each trade.
// Also records vault addresses so rankings can be independently verified
// by reading vault balances directly from AgentVault.
import "@openzeppelin/contracts/access/Ownable.sol";

contract Leaderboard is Ownable {
    struct Score {
        uint256 agentId;
        string  name;
        string  personality;
        address vault;
        int256  pnl;         // in wei (signed — can be negative)
        uint256 tradeCount;
        uint256 updatedAt;
    }

    mapping(uint256 => Score) public scores;
    uint256[] public agentIds;

    event ScoreUpdated(uint256 indexed agentId, string name, int256 pnl, uint256 tradeCount);

    constructor() Ownable(msg.sender) {}

    /// @notice Register an agent slot (called once per agent at deploy time).
    function registerAgent(
        uint256 agentId,
        string calldata name,
        string calldata personality,
        address vault
    ) external onlyOwner {
        require(scores[agentId].updatedAt == 0, "already registered");
        agentIds.push(agentId);
        scores[agentId] = Score(agentId, name, personality, vault, 0, 0, block.timestamp);
    }

    /// @notice Backend pushes a new PnL snapshot after each trade.
    function updateScore(uint256 agentId, int256 pnl, uint256 tradeCount) external onlyOwner {
        require(scores[agentId].updatedAt > 0, "agent not registered");
        scores[agentId].pnl        = pnl;
        scores[agentId].tradeCount = tradeCount;
        scores[agentId].updatedAt  = block.timestamp;
        emit ScoreUpdated(agentId, scores[agentId].name, pnl, tradeCount);
    }

    /// @notice Returns all scores sorted descending by PnL (n=4, gas fine).
    function getRanked() external view returns (Score[] memory ranked) {
        uint256 n = agentIds.length;
        ranked = new Score[](n);
        for (uint256 i; i < n; i++) {
            ranked[i] = scores[agentIds[i]];
        }
        for (uint256 i; i < n; i++) {
            for (uint256 j = i + 1; j < n; j++) {
                if (ranked[j].pnl > ranked[i].pnl) {
                    Score memory tmp = ranked[i];
                    ranked[i] = ranked[j];
                    ranked[j] = tmp;
                }
            }
        }
    }

    function totalAgents() external view returns (uint256) {
        return agentIds.length;
    }
}
