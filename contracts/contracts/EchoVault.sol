// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title EchoVault — On-chain time capsule messages
contract EchoVault {
    struct Capsule {
        address author;
        string message;
        address recipient; // address(0) = public
        uint256 unlockAt;
        bool opened;
        uint256 createdAt;
        string hint; // visible before unlock
    }

    Capsule[] public capsules;
    mapping(address => uint256[]) public myCapsules;
    mapping(address => uint256[]) public receivedCapsules;

    event CapsuleCreated(uint256 indexed id, address author, address recipient, uint256 unlockAt);
    event CapsuleOpened(uint256 indexed id, address opener);

    function create(
        string calldata message,
        address recipient,
        uint256 unlockAt,
        string calldata hint
    ) external {
        require(bytes(message).length > 0, "Empty message");
        require(unlockAt > block.timestamp, "Unlock in future");
        uint256 id = capsules.length;
        capsules.push(Capsule(msg.sender, message, recipient, unlockAt, false, block.timestamp, hint));
        myCapsules[msg.sender].push(id);
        if (recipient != address(0)) receivedCapsules[recipient].push(id);
        emit CapsuleCreated(id, msg.sender, recipient, unlockAt);
    }

    function open(uint256 id) external returns (string memory) {
        Capsule storage c = capsules[id];
        require(block.timestamp >= c.unlockAt, "Not yet");
        require(
            c.recipient == address(0) || c.recipient == msg.sender || c.author == msg.sender,
            "Not for you"
        );
        c.opened = true;
        emit CapsuleOpened(id, msg.sender);
        return c.message;
    }

    function peek(uint256 id) external view returns (
        address author, address recipient, uint256 unlockAt, bool opened,
        uint256 createdAt, string memory hint, bool canRead
    ) {
        Capsule storage c = capsules[id];
        bool can = block.timestamp >= c.unlockAt &&
            (c.recipient == address(0) || c.recipient == msg.sender || c.author == msg.sender);
        return (c.author, c.recipient, c.unlockAt, c.opened, c.createdAt, c.hint, can);
    }

    function readMessage(uint256 id) external view returns (string memory) {
        Capsule storage c = capsules[id];
        require(block.timestamp >= c.unlockAt, "Locked");
        require(
            c.recipient == address(0) || c.recipient == msg.sender || c.author == msg.sender,
            "Not for you"
        );
        return c.message;
    }

    function getMyCapsuleIds() external view returns (uint256[] memory) {
        return myCapsules[msg.sender];
    }

    function getReceivedIds() external view returns (uint256[] memory) {
        return receivedCapsules[msg.sender];
    }

    function total() external view returns (uint256) { return capsules.length; }
}
