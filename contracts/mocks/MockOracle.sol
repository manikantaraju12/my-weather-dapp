// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

interface IWeatherOracle {
    function fulfill(bytes32 requestId, string calldata weatherData) external;
}

contract MockOracle {
    function fulfillWeather(address weatherOracle, bytes32 requestId, string calldata weatherData) external {
        IWeatherOracle(weatherOracle).fulfill(requestId, weatherData);
    }
}
