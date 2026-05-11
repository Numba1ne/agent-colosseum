// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// Stores on-chain metadata for every AI agent competing in the arena.
import "@openzeppelin/contracts/access/Ownable.sol";

contract AgentRegistry is Ownable {
    struct Agent {
        uint256 id;
        string  name;
        string  personality; // "bull" | "bear" | "chaos" | "sage"
        address vault;
        bool    active;
    }

    uint256 public nextId;
    mapping(uint256 => Agent) public agents;
    mapping(address => uint256) public vaultToId;

    event AgentRegistered(uint256 indexed id, string name, string personality, address vault);
    event AgentDeactivated(uint256 indexed id);

    constructor() Ownable(msg.sender) {}

    function register(
        string calldata name,
        string calldata personality,
        address vault
    ) external onlyOwner returns (uint256 id) {
        id = nextId++;
        agents[id] = Agent(id, name, personality, vault, true);
        vaultToId[vault] = id;
        emit AgentRegistered(id, name, personality, vault);
    }

    function deactivate(uint256 id) external onlyOwner {
        agents[id].active = false;
        emit AgentDeactivated(id);
    }

    function getAgent(uint256 id) external view returns (Agent memory) {
        return agents[id];
    }

    function totalAgents() external view returns (uint256) {
        return nextId;
    }
}
