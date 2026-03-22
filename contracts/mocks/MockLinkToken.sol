// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockLinkToken is ERC20 {
    event TransferAndCall(address indexed from, address indexed to, uint256 value, bytes data);

    constructor() ERC20("Mock LINK", "mLINK") {
        _mint(msg.sender, 1_000_000 ether);
    }

    function transferAndCall(address to, uint256 value, bytes calldata data) external returns (bool success) {
        _transfer(msg.sender, to, value);
        emit TransferAndCall(msg.sender, to, value, data);
        return true;
    }
}
